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
#include "EngineUtils.h"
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
#endif

FBWSurfaceDefaults BlackwaterSurfaceDefaults(EBWSurfaceKind Kind)
{
    switch (Kind)
    {
    case EBWSurfaceKind::MatteBrick:      return { 0.86f, 0.00f, 0.34f, 0.0f, 0.09f, false, false };
    case EBWSurfaceKind::Concrete:        return { 0.82f, 0.00f, 0.38f, 0.0f, 0.08f, false, false };
    case EBWSurfaceKind::WetAsphalt:      return { 0.28f, 0.03f, 0.62f, 0.0f, 0.11f, false, false };
    case EBWSurfaceKind::WindowGlass:     return { 0.07f, 0.12f, 0.88f, 0.0f, 0.00f, false, false };
    case EBWSurfaceKind::LitWindowGlass:  return { 0.12f, 0.06f, 0.78f, 1.85f, 0.00f, false, false };
    case EBWSurfaceKind::IndustrialMetal: return { 0.36f, 0.84f, 0.56f, 0.0f, 0.07f, false, false };
    case EBWSurfaceKind::WoodTimber:      return { 0.78f, 0.00f, 0.36f, 0.0f, 0.08f, false, false };
    case EBWSurfaceKind::PineFoliage:     return { 0.72f, 0.00f, 0.32f, 0.0f, 0.06f, true,  false };
    case EBWSurfaceKind::CaveRock:        return { 0.88f, 0.00f, 0.34f, 0.0f, 0.12f, false, false };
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

UMaterial* BuildPbrMaster(bool bTwoSided, bool bChemicalRipple)
{
    UMaterial* Mat = NewObject<UMaterial>(GetTransientPackage());
    Mat->TwoSided = bTwoSided;
    Mat->CheckMaterialUsage(MATUSAGE_InstancedStaticMeshes);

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
    Noise->Scale = bChemicalRipple ? 0.0085f : 0.0022f;
    Noise->Levels = 2;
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
    EditorData->BaseColor.Connect(0, FinalColor);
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
    Mid->SetScalarParameterValue(TEXT("Roughness"), Def.Roughness);
    Mid->SetScalarParameterValue(TEXT("Metallic"), Def.Metallic);
    Mid->SetScalarParameterValue(TEXT("Specular"), Def.Specular);
    Mid->SetScalarParameterValue(TEXT("Weathering"), Def.WeatheringAmount);
    const FLinearColor Emissive = Def.EmissiveStrength > 0.f ? (Tint * Def.EmissiveStrength) : FLinearColor::Black;
    Mid->SetVectorParameterValue(TEXT("EmissiveColor"), Emissive);
    return Mid;
}

void BlackwaterEnsureAtmosphereRig(UWorld* World, const FVector& Origin)
{
    if (!World) return;

    auto HasActorOfClass = [&](UClass* Cls) -> bool
    {
        for (TActorIterator<AActor> It(World, Cls); It; ++It)
        {
            if (IsValid(*It) && !It->IsActorBeingDestroyed()) return true;
        }
        return false;
    };

    FActorSpawnParameters Params;
    Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;

    // 1. Overcast late-afternoon raking directional light aimed onto Ashwick & Blackwater street facades.
    if (!HasActorOfClass(ADirectionalLight::StaticClass()))
    {
        if (ADirectionalLight* Sun = World->SpawnActor<ADirectionalLight>(Origin + FVector(0.f, 0.f, 2000.f), FRotator(-34.f, -142.f, 0.f), Params))
        {
            if (UDirectionalLightComponent* Comp = Cast<UDirectionalLightComponent>(Sun->GetLightComponent()))
            {
                Comp->SetMobility(EComponentMobility::Movable);
                Comp->SetIntensity(3.1f);
                Comp->SetLightColor(FLinearColor(0.84f, 0.89f, 0.96f));
                Comp->SetAtmosphereSunLight(true);
                Comp->SetAtmosphereSunLightIndex(0);
                Comp->DynamicShadowDistanceMovableLight = 12000.f;
                Comp->DynamicShadowCascades = 3;
                Comp->SetCastShadows(true);
            }
        }
    }

    // 2. Physical sky atmosphere + cool overcast sky light fill (captured scene works in both PIE and offscreen captures).
    if (!HasActorOfClass(ASkyAtmosphere::StaticClass()))
    {
        World->SpawnActor<ASkyAtmosphere>(Origin, FRotator::ZeroRotator, Params);
    }
    if (!HasActorOfClass(ASkyLight::StaticClass()))
    {
        if (ASkyLight* Sky = World->SpawnActor<ASkyLight>(Origin + FVector(0.f, 0.f, 1500.f), FRotator::ZeroRotator, Params))
        {
            if (USkyLightComponent* Comp = Sky->GetLightComponent())
            {
                Comp->SetMobility(EComponentMobility::Movable);
                Comp->SourceType = ESkyLightSourceType::SLS_CapturedScene;
                Comp->bRealTimeCapture = false;
                Comp->bLowerHemisphereIsBlack = false;
                Comp->LowerHemisphereColor = FLinearColor(0.14f, 0.17f, 0.22f);
                Comp->SetIntensity(1.35f);
                Comp->SetLightColor(FLinearColor(0.76f, 0.84f, 0.96f));
                Comp->RecaptureSky();
            }
        }
    }

    // 3. Eerie coastal/industrial exponential mist for tower & forest depth.
    if (!HasActorOfClass(AExponentialHeightFog::StaticClass()))
    {
        if (AExponentialHeightFog* Fog = World->SpawnActor<AExponentialHeightFog>(Origin + FVector(0.f, 0.f, 220.f), FRotator::ZeroRotator, Params))
        {
            if (UExponentialHeightFogComponent* Comp = Fog->GetComponent())
            {
                Comp->SetMobility(EComponentMobility::Movable);
                Comp->SetFogDensity(0.010f);
                Comp->SetFogHeightFalloff(0.24f);
                Comp->SetFogInscatteringColor(FLinearColor(0.15f, 0.21f, 0.27f));
                Comp->SetFogMaxOpacity(0.76f);
                Comp->SetStartDistance(950.f);
            }
        }
    }

    // 4. Moody survival-horror filmic post-process grade with controlled emissive bloom.
    if (!HasActorOfClass(APostProcessVolume::StaticClass()))
    {
        if (APostProcessVolume* PP = World->SpawnActor<APostProcessVolume>(Origin, FRotator::ZeroRotator, Params))
        {
            PP->bUnbound = true;
            PP->Priority = 5.0f;
            FPostProcessSettings& S = PP->Settings;
            S.bOverride_BloomIntensity = true;
            S.BloomIntensity = 0.58f;
            S.bOverride_BloomThreshold = true;
            S.BloomThreshold = 0.95f;
            S.bOverride_VignetteIntensity = true;
            S.VignetteIntensity = 0.34f;
            S.bOverride_ColorSaturation = true;
            S.ColorSaturation = FVector4(0.90f, 0.93f, 0.95f, 1.0f);
            S.bOverride_ColorContrast = true;
            S.ColorContrast = FVector4(1.06f, 1.06f, 1.08f, 1.0f);
            S.bOverride_ColorGamma = true;
            S.ColorGamma = FVector4(0.96f, 0.98f, 1.02f, 1.0f);
            S.bOverride_AutoExposureMinBrightness = true;
            S.AutoExposureMinBrightness = 0.30f;
            S.bOverride_AutoExposureMaxBrightness = true;
            S.AutoExposureMaxBrightness = 1.65f;
            S.bOverride_AmbientOcclusionIntensity = true;
            S.AmbientOcclusionIntensity = 0.55f;
            S.bOverride_AmbientOcclusionRadius = true;
            S.AmbientOcclusionRadius = 180.f;
        }
    }

    UE_LOG(LogTemp, Display, TEXT("Blackwater visuals: PBR surface cache and dusk survival-horror atmosphere rig ready"));
}
