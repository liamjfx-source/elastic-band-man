#include "BlackwaterVisuals.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/PostProcessVolume.h"
#include "Engine/SkyLight.h"
#include "Engine/World.h"
#include "Engine/Texture2D.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Misc/Paths.h"
#include "Misc/FileHelper.h"
#include "ImageUtils.h"
#include "EngineUtils.h"
#include "HAL/IConsoleManager.h"
#include "Materials/Material.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#if WITH_EDITOR
#include "Materials/MaterialExpressionAdd.h"
#include "Materials/MaterialExpressionConstant.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionNoise.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionSine.h"
#include "Materials/MaterialExpressionTime.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/MaterialExpressionWorldPosition.h"
#include "Materials/MaterialExpressionTextureObjectParameter.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionPixelNormalWS.h"
#include "Materials/MaterialExpressionVertexColor.h"
#endif

FBWSurfaceDefaults BlackwaterSurfaceDefaults(EBWSurfaceKind Kind)
{
    switch (Kind)
    {
    // Keep weathering tiny: larger values produced visible road/facade striping in real PIE.
    case EBWSurfaceKind::MatteBrick:      return { 0.86f, 0.00f, 0.34f, 0.0f, 0.035f, false, false };
    case EBWSurfaceKind::Concrete:        return { 0.82f, 0.00f, 0.38f, 0.0f, 0.030f, false, false };
    case EBWSurfaceKind::WetAsphalt:      return { 0.70f, 0.00f, 0.35f, 0.0f, 0.020f, false, false };
    case EBWSurfaceKind::WindowGlass:     return { 0.07f, 0.12f, 0.88f, 0.0f, 0.00f, false, false };
    case EBWSurfaceKind::LitWindowGlass:  return { 0.12f, 0.06f, 0.78f, 1.85f, 0.00f, false, false };
    case EBWSurfaceKind::IndustrialMetal: return { 0.36f, 0.84f, 0.56f, 0.0f, 0.025f, false, false };
    case EBWSurfaceKind::WoodTimber:      return { 0.78f, 0.00f, 0.36f, 0.0f, 0.030f, false, false };
    case EBWSurfaceKind::PineFoliage:     return { 0.72f, 0.00f, 0.32f, 0.0f, 0.020f, true,  false };
    case EBWSurfaceKind::CaveRock:        return { 0.88f, 0.00f, 0.34f, 0.0f, 0.040f, false, false };
    case EBWSurfaceKind::EmissiveWarm:    return { 0.18f, 0.00f, 0.50f, 5.5f, 0.00f, false, false };
    case EBWSurfaceKind::EmissiveSign:    return { 0.20f, 0.00f, 0.50f, 4.2f, 0.00f, false, false };
    case EBWSurfaceKind::ChemicalOZ13:    return { 0.10f, 0.02f, 0.80f, 2.15f, 0.00f, false, true  };
    default:                              return {};
    }
}

namespace
{
#if WITH_EDITOR
// Lightweight world-space weathering & animated OZ-13 ripple master materials.
// Transient package cache avoids recreating master shaders per building/world.
TWeakObjectPtr<UMaterial> CachedStandardMaster;
TWeakObjectPtr<UMaterial> CachedTwoSidedMaster;
TWeakObjectPtr<UMaterial> CachedChemicalMaster;

template<typename TExpr>
TExpr* AddExpr(UMaterial* Mat)
{
    TExpr* Expr = NewObject<TExpr>(Mat);
    Mat->GetExpressionCollection().AddExpression(Expr);
    return Expr;
}

// Reuse the approved brick source art; generate neutral aggregate/grain textures
// for the other preview surfaces without purchasing assets. Texture lifetime is
// held by the material/MID; these weak caches do not own world objects.
TMap<EBWSurfaceKind,TWeakObjectPtr<UTexture2D>> CachedSurfaceTextures;

UTexture2D* SurfaceTexture(EBWSurfaceKind Kind)
{
    if (const auto* Existing=CachedSurfaceTextures.Find(Kind))
        if (Existing->IsValid()) return Existing->Get();
    UTexture2D* Tex=nullptr;
    if (Kind==EBWSurfaceKind::MatteBrick)
    {
        TArray<uint8> Bytes;
        const FString Path=FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectDir(),TEXT("../docs/assets/modular/brick-planar.jpg")));
        if(FFileHelper::LoadFileToArray(Bytes,*Path)) Tex=FImageUtils::ImportBufferAsTexture2D(Bytes);
    }
    else if (Kind==EBWSurfaceKind::Concrete || Kind==EBWSurfaceKind::WetAsphalt || Kind==EBWSurfaceKind::WoodTimber || Kind==EBWSurfaceKind::CaveRock || Kind==EBWSurfaceKind::PineFoliage)
    {
        constexpr int32 Size=256;
        Tex=UTexture2D::CreateTransient(Size,Size,PF_B8G8R8A8);
        if(Tex && Tex->GetPlatformData() && Tex->GetPlatformData()->Mips.Num())
        {
            auto& Mip=Tex->GetPlatformData()->Mips[0];
            FColor* Pixels=static_cast<FColor*>(Mip.BulkData.Lock(LOCK_READ_WRITE));
            FRandomStream RNG(792031+int32(Kind)*173);
            for(int32 Y=0;Y<Size;++Y) for(int32 X=0;X<Size;++X)
            {
                const float U=2.f*PI*float(X)/Size,V=2.f*PI*float(Y)/Size;
                const float N=RNG.FRandRange(-1.f,1.f);
                float Value=0.85f;
                switch(Kind)
                {
                case EBWSurfaceKind::WetAsphalt: Value=.90f+.09f*N;break;
                case EBWSurfaceKind::Concrete: Value=.90f+.07f*N+.05f*FMath::Sin(U*3+V*2);break;
                case EBWSurfaceKind::WoodTimber: Value=.85f+.12f*FMath::Sin(U*11+1.7f*FMath::Sin(V*2))+.035f*N;break;
                case EBWSurfaceKind::CaveRock: Value=.78f+.08f*N+.13f*FMath::Sin(U*3+V*4+FMath::Sin(U*7));break;
                case EBWSurfaceKind::PineFoliage: Value=.84f+.12f*N+.04f*FMath::Sin(U*13+V*9);break;
                default: break;
                }
                const uint8 C=uint8(FMath::Clamp(Value,0.f,1.f)*255.f);
                Pixels[Y*Size+X]=FColor(C,C,C,255);
            }
            Mip.BulkData.Unlock();
        }
    }
    if(Tex)
    {
        Tex->SRGB=true;
        Tex->AddressX=TA_Wrap; Tex->AddressY=TA_Wrap;
        Tex->Filter=TF_Bilinear; Tex->NeverStream=true;
        Tex->UpdateResource();
        CachedSurfaceTextures.Add(Kind,Tex);
    }
    return Tex;
}

UMaterial* BuildPbrMaster(bool bTwoSided, bool bChemicalRipple, bool bVertexTint=false)
{
    UMaterial* Mat = NewObject<UMaterial>(GetTransientPackage());
    Mat->TwoSided = bTwoSided;
    // Explicit ISM usage prevents WorldGridMaterial / white fallback when batches are instanced.
    Mat->bUsedWithInstancedStaticMeshes=true;

    auto* ColorParam = AddExpr<UMaterialExpressionVectorParameter>(Mat);
    ColorParam->ParameterName = TEXT("Color");
    ColorParam->DefaultValue = FLinearColor(0.5f, 0.5f, 0.5f, 1.f);

    auto* RoughParam = AddExpr<UMaterialExpressionScalarParameter>(Mat);
    RoughParam->ParameterName = TEXT("Roughness");
    RoughParam->DefaultValue = 0.75f;

    auto* MetalParam = AddExpr<UMaterialExpressionScalarParameter>(Mat);
    MetalParam->ParameterName = TEXT("Metallic");
    MetalParam->DefaultValue = 0.0f;

    auto* SpecParam = AddExpr<UMaterialExpressionScalarParameter>(Mat);
    SpecParam->ParameterName = TEXT("Specular");
    SpecParam->DefaultValue = 0.45f;

    auto* EmissiveParam = AddExpr<UMaterialExpressionVectorParameter>(Mat);
    EmissiveParam->ParameterName = TEXT("EmissiveColor");
    EmissiveParam->DefaultValue = FLinearColor::Black;

    auto* WeatherParam = AddExpr<UMaterialExpressionScalarParameter>(Mat);
    WeatherParam->ParameterName = TEXT("Weathering");
    WeatherParam->DefaultValue = 0.0f;

    // Organic non-repeating 3D gradient noise (zero texture taps, LWC-safe, zero striping or checkerboards).
    auto* WorldPos = AddExpr<UMaterialExpressionWorldPosition>(Mat);
    auto* Noise = AddExpr<UMaterialExpressionNoise>(Mat);
    Noise->NoiseFunction = NOISEFUNCTION_GradientALU;
    // Higher spatial frequency + tiny weathering amplitude avoids low-frequency road/facade stripes in PIE.
    Noise->Scale = bChemicalRipple ? 0.0085f : 0.011f;
    Noise->Levels = 1;
    Noise->bTurbulence = false;
    Noise->OutputMin = -1.0f;
    Noise->OutputMax = 1.0f;
    Noise->Position.Connect(0, WorldPos);
    UMaterialExpression* NoiseExpr = Noise;
    if (bChemicalRipple)
    {
        auto* PhaseScale = AddExpr<UMaterialExpressionConstant>(Mat);
        PhaseScale->R = 4.5f;
        auto* NoisePhase = AddExpr<UMaterialExpressionMultiply>(Mat);
        NoisePhase->A.Connect(0, Noise); NoisePhase->B.Connect(0, PhaseScale);
        auto* TimeExpr = AddExpr<UMaterialExpressionTime>(Mat);
        auto* SpeedConst = AddExpr<UMaterialExpressionConstant>(Mat);
        SpeedConst->R = 1.6f;
        auto* TimePhase = AddExpr<UMaterialExpressionMultiply>(Mat);
        TimePhase->A.Connect(0, TimeExpr); TimePhase->B.Connect(0, SpeedConst);
        auto* RipplePhase = AddExpr<UMaterialExpressionAdd>(Mat);
        RipplePhase->A.Connect(0, NoisePhase); RipplePhase->B.Connect(0, TimePhase);
        auto* RippleWave = AddExpr<UMaterialExpressionSine>(Mat);
        RippleWave->Input.Connect(0, RipplePhase);
        NoiseExpr = RippleWave;
    }

    // Modulate base colour gently by (1 + Noise * Weathering) so walls/roads break up flatness organically.
    auto* WeatherMod = AddExpr<UMaterialExpressionMultiply>(Mat);
    WeatherMod->A.Connect(0, NoiseExpr); WeatherMod->B.Connect(0, WeatherParam);
    auto* OneConst = AddExpr<UMaterialExpressionConstant>(Mat);
    OneConst->R = 1.0f;
    auto* ColorScale = AddExpr<UMaterialExpressionAdd>(Mat);
    ColorScale->A.Connect(0, OneConst); ColorScale->B.Connect(0, WeatherMod);
    auto* FinalColor = AddExpr<UMaterialExpressionMultiply>(Mat);
    FinalColor->A.Connect(0, ColorParam); FinalColor->B.Connect(0, ColorScale);

    // Gently vary roughness by +/- Weathering*0.65 (gives damp asphalt patches and matte wall mottling).
    auto* RoughAmpConst = AddExpr<UMaterialExpressionConstant>(Mat);
    RoughAmpConst->R = 0.65f;
    auto* RoughDelta = AddExpr<UMaterialExpressionMultiply>(Mat);
    RoughDelta->A.Connect(0, WeatherMod); RoughDelta->B.Connect(0, RoughAmpConst);
    auto* FinalRough = AddExpr<UMaterialExpressionAdd>(Mat);
    FinalRough->A.Connect(0, RoughParam); FinalRough->B.Connect(0, RoughDelta);

    auto* EditorData = Mat->GetEditorOnlyData();
    // World-space triplanar colour projection: consistent physical texel size
    // across long roads and differently sized instanced wall meshes.
    // A white default preserves all untextured surface types.
    auto* DetailTexture=AddExpr<UMaterialExpressionTextureObjectParameter>(Mat);
    DetailTexture->ParameterName=TEXT("SurfaceDetail");
    DetailTexture->Texture=LoadObject<UTexture>(nullptr,TEXT("/Engine/EngineResources/WhiteSquareTexture.WhiteSquareTexture"));
    auto* TileSize=AddExpr<UMaterialExpressionScalarParameter>(Mat);
    TileSize->ParameterName=TEXT("DetailTileCm");
    TileSize->DefaultValue=100.f;
    auto* SurfaceNormal=AddExpr<UMaterialExpressionPixelNormalWS>(Mat);
    auto* Projection=AddExpr<UMaterialExpressionCustom>(Mat);
    Projection->OutputType=CMOT_Float3;
    Projection->Code=TEXT("float3 p=(float3)Position/max(Tile,1.0); float3 w=pow(abs(Normal),4.0); w/=max(w.x+w.y+w.z,0.0001); return Texture2DSample(Detail,DetailSampler,p.yz).rgb*w.x+Texture2DSample(Detail,DetailSampler,p.xz).rgb*w.y+Texture2DSample(Detail,DetailSampler,p.xy).rgb*w.z;");
    auto Input=[&](FName Name,UMaterialExpression* Expr){FCustomInput I; I.InputName=Name; I.Input.Connect(0,Expr); Projection->Inputs.Add(I);};
    Input(TEXT("Detail"),DetailTexture); Input(TEXT("Position"),WorldPos);
    Input(TEXT("Normal"),SurfaceNormal); Input(TEXT("Tile"),TileSize);
    auto* TexturedColor=AddExpr<UMaterialExpressionMultiply>(Mat);
    TexturedColor->A.Connect(0,FinalColor); TexturedColor->B.Connect(0,Projection);
    if(bVertexTint)
    {
        auto* Vertex=AddExpr<UMaterialExpressionVertexColor>(Mat);
        auto* Combined=AddExpr<UMaterialExpressionMultiply>(Mat);
        Combined->A.Connect(0,TexturedColor);Combined->B.Connect(0,Vertex);
        EditorData->BaseColor.Connect(0,Combined);
    }
    else EditorData->BaseColor.Connect(0,TexturedColor);
    EditorData->Roughness.Connect(0, FinalRough);
    EditorData->Metallic.Connect(0, MetalParam);
    EditorData->Specular.Connect(0, SpecParam);

    if (bChemicalRipple)
    {
        // Pulse OZ-13 emissive between 0.72x and 1.28x across 2D ripple cells without blowing out to white.
        auto* AmpConst = AddExpr<UMaterialExpressionConstant>(Mat);
        AmpConst->R = 0.28f;
        auto* BasePulse = AddExpr<UMaterialExpressionConstant>(Mat);
        BasePulse->R = 1.00f;
        auto* WaveAmp = AddExpr<UMaterialExpressionMultiply>(Mat);
        WaveAmp->A.Connect(0, NoiseExpr); WaveAmp->B.Connect(0, AmpConst);
        auto* PulseScale = AddExpr<UMaterialExpressionAdd>(Mat);
        PulseScale->A.Connect(0, BasePulse); PulseScale->B.Connect(0, WaveAmp);
        auto* FinalEmissive = AddExpr<UMaterialExpressionMultiply>(Mat);
        FinalEmissive->A.Connect(0, EmissiveParam); FinalEmissive->B.Connect(0, PulseScale);
        EditorData->EmissiveColor.Connect(0, FinalEmissive);
    }
    else
    {
        EditorData->EmissiveColor.Connect(0, EmissiveParam);
    }

    Mat->PostEditChange();
    return Mat;
}

UMaterial* GetMasterFor(const FBWSurfaceDefaults& Def)
{
    if (Def.bAnimatedRipples)
    {
        if (!CachedChemicalMaster.IsValid()) CachedChemicalMaster = BuildPbrMaster(false, true);
        return CachedChemicalMaster.Get();
    }
    if (Def.bTwoSided)
    {
        if (!CachedTwoSidedMaster.IsValid()) CachedTwoSidedMaster = BuildPbrMaster(true, false);
        return CachedTwoSidedMaster.Get();
    }
    if (!CachedStandardMaster.IsValid()) CachedStandardMaster = BuildPbrMaster(false, false);
    return CachedStandardMaster.Get();
}
#endif
}

UMaterialInstanceDynamic* BlackwaterCreateSurfaceMID(UObject* Outer, EBWSurfaceKind Kind, const FLinearColor& Tint, UMaterialInterface* Fallback)
{
    const FBWSurfaceDefaults Def = BlackwaterSurfaceDefaults(Kind);
    UMaterialInterface* Base = nullptr;
#if WITH_EDITOR
    Base = GetMasterFor(Def);
#endif
    if (!Base) Base = Fallback;
    if (!Base) Base = LoadObject<UMaterialInterface>(nullptr, TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if (!Base) return nullptr;

    UMaterialInstanceDynamic* Mid = UMaterialInstanceDynamic::Create(Base, Outer);
    if (!Mid) return nullptr;
    Mid->SetVectorParameterValue(TEXT("Color"), Tint);
#if WITH_EDITOR
    if(UTexture2D* Detail=SurfaceTexture(Kind))
    {
        Mid->SetTextureParameterValue(TEXT("SurfaceDetail"),Detail);
        const float Tile=Kind==EBWSurfaceKind::MatteBrick?120.f:Kind==EBWSurfaceKind::WoodTimber?85.f:Kind==EBWSurfaceKind::CaveRock?180.f:Kind==EBWSurfaceKind::PineFoliage?45.f:90.f;
        Mid->SetScalarParameterValue(TEXT("DetailTileCm"),Tile);
        if(Kind==EBWSurfaceKind::MatteBrick)
            Mid->SetVectorParameterValue(TEXT("Color"),FMath::Lerp(Tint,FLinearColor::White,.65f));
    }
#endif
    Mid->SetScalarParameterValue(TEXT("Roughness"), Def.Roughness);
    Mid->SetScalarParameterValue(TEXT("Metallic"), Def.Metallic);
    Mid->SetScalarParameterValue(TEXT("Specular"), Def.Specular);
    Mid->SetScalarParameterValue(TEXT("Weathering"), Def.WeatheringAmount);
    const FLinearColor Emissive = Def.EmissiveStrength > 0.f ? (Tint * Def.EmissiveStrength) : FLinearColor::Black;
    Mid->SetVectorParameterValue(TEXT("EmissiveColor"), Emissive);
    return Mid;
}

void BlackwaterUpgradeImportedMaterials(UStaticMeshComponent* Component)
{
#if WITH_EDITOR
    if(!Component||!Component->GetStaticMesh())return;
    static TWeakObjectPtr<UMaterial> ImportedMaster;
    if(!ImportedMaster.IsValid())ImportedMaster=BuildPbrMaster(false,false,true);
    const auto& Slots=Component->GetStaticMesh()->GetStaticMaterials();
    for(int32 Index=0;Index<Slots.Num();++Index)
    {
        FString Name=Slots[Index].MaterialSlotName.ToString()+TEXT(" ")+Slots[Index].ImportedMaterialSlotName.ToString();
        const auto* Existing=Component->GetMaterial(Index);
        const FString Current=Existing?Existing->GetName():FString();
        Name+=TEXT(" ")+Current;
        if(Name.Contains(TEXT("OriginalSign"))||Name.Contains(TEXT("OriginalFoliage"))||Current.Contains(TEXT("Original_")))continue;
        EBWSurfaceKind Kind=EBWSurfaceKind::Concrete;
        if(Name.Contains(TEXT("Brick")))Kind=EBWSurfaceKind::MatteBrick;
        else if(Name.Contains(TEXT("Road")))Kind=EBWSurfaceKind::WetAsphalt;
        else if(Name.Contains(TEXT("Timber")))Kind=EBWSurfaceKind::WoodTimber;
        else if(Name.Contains(TEXT("Earth")))Kind=EBWSurfaceKind::CaveRock;
        else if(Name.Contains(TEXT("Water")))continue;
        else if(!Name.Contains(TEXT("VertexTint"))&&!Current.Contains(TEXT("SourceVertexTint")))continue;
        auto* Mid=UMaterialInstanceDynamic::Create(ImportedMaster.Get(),Component);
        if(!Mid)continue;
        const auto Def=BlackwaterSurfaceDefaults(Kind);
        Mid->SetVectorParameterValue(TEXT("Color"),FLinearColor::White);
        Mid->SetScalarParameterValue(TEXT("Roughness"),Def.Roughness);
        Mid->SetScalarParameterValue(TEXT("Metallic"),Def.Metallic);
        Mid->SetScalarParameterValue(TEXT("Specular"),Def.Specular);
        if(auto* Detail=SurfaceTexture(Kind))Mid->SetTextureParameterValue(TEXT("SurfaceDetail"),Detail);
        Mid->SetScalarParameterValue(TEXT("DetailTileCm"),Kind==EBWSurfaceKind::MatteBrick?120.f:Kind==EBWSurfaceKind::WoodTimber?85.f:90.f);
        Component->SetMaterial(Index,Mid);
    }
#endif
}
void BlackwaterEnsureAtmosphereRig(UWorld* World, const FVector& Origin, bool bImportedWorld)
{
    if (!World) return;

    // Apply Liam's accepted QA-02 temporal workaround even if DefaultEngine.ini was overridden by Editor prefs.
    if (IConsoleVariable* AA = IConsoleManager::Get().FindConsoleVariable(TEXT("r.AntiAliasingMethod")))
    {
        AA->Set(1, ECVF_SetByCode);
    }
    if (IConsoleVariable* MB = IConsoleManager::Get().FindConsoleVariable(TEXT("r.MotionBlurQuality")))
    {
        MB->Set(0, ECVF_SetByCode);
    }
    if (IConsoleVariable* SP = IConsoleManager::Get().FindConsoleVariable(TEXT("r.ScreenPercentage")))
    {
        SP->Set(100.f, ECVF_SetByCode);
    }

    auto FindFirst = [&](UClass* Cls) -> AActor*
    {
        for (TActorIterator<AActor> It(World, Cls); It; ++It)
        {
            if (IsValid(*It) && !It->IsActorBeingDestroyed()) return *It;
        }
        return nullptr;
    };

    FActorSpawnParameters Params;
    Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;

    auto ConfigureSun = [bImportedWorld](UDirectionalLightComponent* Comp)
    {
        if (!Comp) return;
        Comp->SetMobility(EComponentMobility::Movable);
        Comp->SetIntensity(2.35f);
        Comp->SetLightColor(FLinearColor(0.84f, 0.89f, 0.96f));
        Comp->SetAtmosphereSunLight(true);
        Comp->SetAtmosphereSunLightIndex(0);
        // The imported town is one large mesh. The preview's 120 m cascade aliases into road stripes.
        Comp->DynamicShadowDistanceMovableLight = bImportedWorld ? 48000.f : 12000.f;
        Comp->DynamicShadowCascades = bImportedWorld ? 4 : 3;
        if (bImportedWorld)
        {
            Comp->ShadowSlopeBias = 1.35f;
            Comp->ContactShadowLength = 0.08f;
        }
        Comp->SetCastShadows(true);
    };

    auto ConfigureSky = [](USkyLightComponent* Comp)
    {
        if (!Comp) return;
        Comp->SetMobility(EComponentMobility::Movable);
        Comp->SourceType = ESkyLightSourceType::SLS_CapturedScene;
        Comp->bRealTimeCapture = false;
        // Untitled PIE maps often ship with LowerHemisphereIsBlack=true → crushed blue-black facade shadows.
        Comp->bLowerHemisphereIsBlack = false;
        Comp->LowerHemisphereColor = FLinearColor(0.16f, 0.19f, 0.24f);
        Comp->SetIntensity(1.85f);
        Comp->SetLightColor(FLinearColor(0.78f, 0.85f, 0.96f));
        Comp->RecaptureSky();
    };

    auto ConfigureFog = [](UExponentialHeightFogComponent* Comp)
    {
        if (!Comp) return;
        Comp->SetMobility(EComponentMobility::Movable);
        Comp->SetFogDensity(0.014f);
        Comp->SetFogHeightFalloff(0.24f);
        Comp->SetFogInscatteringColor(FLinearColor(0.18f, 0.23f, 0.28f));
        Comp->SetFogMaxOpacity(0.70f);
        Comp->SetStartDistance(1800.f);
    };

    auto ApplyPostProcess = [](FPostProcessSettings& S)
    {
        S.bOverride_BloomIntensity = true;
        S.BloomIntensity = 0.42f;
        S.bOverride_BloomThreshold = true;
        S.BloomThreshold = 1.05f;
        S.bOverride_VignetteIntensity = true;
        S.VignetteIntensity = 0.22f;
        S.bOverride_ColorSaturation = true;
        S.ColorSaturation = FVector4(1.02f, 1.03f, 1.02f, 1.0f);
        S.bOverride_ColorContrast = true;
        S.ColorContrast = FVector4(1.04f, 1.04f, 1.05f, 1.0f);
        S.bOverride_ColorGamma = true;
        S.ColorGamma = FVector4(0.98f, 0.99f, 1.01f, 1.0f);
        S.bOverride_AutoExposureMinBrightness = true;
        S.AutoExposureMinBrightness = 0.45f;
        S.bOverride_AutoExposureMaxBrightness = true;
        S.AutoExposureMaxBrightness = 1.35f;
        S.bOverride_AmbientOcclusionIntensity = true;
        S.AmbientOcclusionIntensity = 0.40f;
        S.bOverride_AmbientOcclusionRadius = true;
        S.AmbientOcclusionRadius = 160.f;
        S.bOverride_MotionBlurAmount = true;
        S.MotionBlurAmount = 0.f;
    };

    // 1. Directional sun: tune existing Untitled map light or spawn one.
    if (AActor* ExistingSun = FindFirst(ADirectionalLight::StaticClass()))
    {
        if (ADirectionalLight* Sun = Cast<ADirectionalLight>(ExistingSun))
        {
            // Directional lights store a -46 pitch on the component, so Euler compare is unstable.
            // Keep the light's forward direction across the stationary-to-movable change.
            const FVector AuthoredForward = Sun->GetActorForwardVector();
            ConfigureSun(Cast<UDirectionalLightComponent>(Sun->GetLightComponent()));
            Sun->SetActorRotation(bImportedWorld ? AuthoredForward.Rotation() : FRotator(-34.f, -142.f, 0.f));
        }
    }
    else if (ADirectionalLight* Sun = World->SpawnActor<ADirectionalLight>(Origin + FVector(0.f, 0.f, 2000.f), FRotator(-34.f, -142.f, 0.f), Params))
    {
        ConfigureSun(Cast<UDirectionalLightComponent>(Sun->GetLightComponent()));
    }

    // 2. Sky atmosphere + skylight fill (always retune existing skylight — this was the QA-02 crushed-shadow cause).
    if (!FindFirst(ASkyAtmosphere::StaticClass()))
    {
        World->SpawnActor<ASkyAtmosphere>(Origin, FRotator::ZeroRotator, Params);
    }
    if (AActor* ExistingSky = FindFirst(ASkyLight::StaticClass()))
    {
        if (ASkyLight* Sky = Cast<ASkyLight>(ExistingSky))
        {
            ConfigureSky(Sky->GetLightComponent());
        }
    }
    else if (ASkyLight* Sky = World->SpawnActor<ASkyLight>(Origin + FVector(0.f, 0.f, 1500.f), FRotator::ZeroRotator, Params))
    {
        ConfigureSky(Sky->GetLightComponent());
    }

    // 3. Height fog: retune existing or spawn.
    if (AActor* ExistingFog = FindFirst(AExponentialHeightFog::StaticClass()))
    {
        if (AExponentialHeightFog* Fog = Cast<AExponentialHeightFog>(ExistingFog))
        {
            ConfigureFog(Fog->GetComponent());
        }
    }
    else if (AExponentialHeightFog* Fog = World->SpawnActor<AExponentialHeightFog>(Origin + FVector(0.f, 0.f, 220.f), FRotator::ZeroRotator, Params))
    {
        ConfigureFog(Fog->GetComponent());
    }

    // 4. Post-process: prefer a tagged Blackwater volume; otherwise retune one unbound volume or spawn.
    APostProcessVolume* BWVolume = nullptr;
    for (TActorIterator<APostProcessVolume> It(World); It; ++It)
    {
        if (IsValid(*It) && It->ActorHasTag(FName(TEXT("BWAtmosphere"))))
        {
            BWVolume = *It;
            break;
        }
    }
    if (!BWVolume)
    {
        for (TActorIterator<APostProcessVolume> It(World); It; ++It)
        {
            if (IsValid(*It) && It->bUnbound)
            {
                BWVolume = *It;
                break;
            }
        }
    }
    if (!BWVolume)
    {
        BWVolume = World->SpawnActor<APostProcessVolume>(Origin, FRotator::ZeroRotator, Params);
    }
    if (BWVolume)
    {
        BWVolume->Tags.AddUnique(FName(TEXT("BWAtmosphere")));
        BWVolume->bUnbound = true;
        BWVolume->Priority = 5.0f;
        ApplyPostProcess(BWVolume->Settings);
    }

    UE_LOG(LogTemp, Display, TEXT("Blackwater visuals: retuned existing or spawned dusk survival-horror atmosphere rig"));
}
