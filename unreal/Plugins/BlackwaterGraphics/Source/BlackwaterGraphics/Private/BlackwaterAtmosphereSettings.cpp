#include "BlackwaterAtmosphereSettings.h"
#include "HAL/IConsoleManager.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace BWAtmoJson
{
    static FLinearColor Color(const TArray<TSharedPtr<FJsonValue>>* Arr, const FLinearColor& Fallback)
    {
        if (!Arr || Arr->Num() < 3) return Fallback;
        return FLinearColor(
            static_cast<float>((*Arr)[0]->AsNumber()),
            static_cast<float>((*Arr)[1]->AsNumber()),
            static_cast<float>((*Arr)[2]->AsNumber()),
            Arr->Num() > 3 ? static_cast<float>((*Arr)[3]->AsNumber()) : 1.f);
    }

    static EBWGraphicsQualityTier TierFromString(const FString& Name)
    {
        if (Name.Equals(TEXT("mobile_low"), ESearchCase::IgnoreCase)) return EBWGraphicsQualityTier::MobileLow;
        if (Name.Equals(TEXT("mobile_medium"), ESearchCase::IgnoreCase)) return EBWGraphicsQualityTier::MobileMedium;
        if (Name.Equals(TEXT("desktop_high"), ESearchCase::IgnoreCase)) return EBWGraphicsQualityTier::DesktopHigh;
        if (Name.Equals(TEXT("desktop_epic"), ESearchCase::IgnoreCase)) return EBWGraphicsQualityTier::DesktopEpic;
        return EBWGraphicsQualityTier::MobileMedium;
    }
}

bool UBlackwaterAtmosphereLibrary::LoadProfilesFromJson(const FString& Json, FString& OutError)
{
    TSharedPtr<FJsonObject> Root;
    const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Json);
    if (!FJsonSerializer::Deserialize(Reader, Root) || !Root.IsValid())
    {
        OutError = TEXT("Invalid atmosphere JSON");
        return false;
    }

    Atmospheres.Reset();
    Scalability.Reset();

    const TArray<TSharedPtr<FJsonValue>>* AtmoArr = nullptr;
    if (Root->TryGetArrayField(TEXT("atmospheres"), AtmoArr) && AtmoArr)
    {
        for (const TSharedPtr<FJsonValue>& Value : *AtmoArr)
        {
            const TSharedPtr<FJsonObject> Obj = Value->AsObject();
            if (!Obj.IsValid()) continue;
            FBWAtmosphereProfile P;
            FString Id;
            if (!Obj->TryGetStringField(TEXT("id"), Id)) continue;
            P.Id = FName(*Id);
            const TArray<TSharedPtr<FJsonValue>>* Fog = nullptr;
            if (Obj->TryGetArrayField(TEXT("fogInscattering"), Fog)) P.FogInscattering = BWAtmoJson::Color(Fog, P.FogInscattering);
            double D = P.FogDensity, H = P.FogHeightFalloff, S = P.FogStartDistance, Lux = P.DirectionalLightLux, Sky = P.SkyLightIntensity;
            double Bloom = P.BloomIntensity, Bias = P.AutoExposureBias, AO = P.AmbientOcclusionIntensity, Vig = P.VignetteIntensity, Sat = P.ColorGradingSaturation, Veil = P.ChemicalVeil;
            Obj->TryGetNumberField(TEXT("fogDensity"), D);
            Obj->TryGetNumberField(TEXT("fogHeightFalloff"), H);
            Obj->TryGetNumberField(TEXT("fogStartDistance"), S);
            Obj->TryGetNumberField(TEXT("directionalLightLux"), Lux);
            Obj->TryGetNumberField(TEXT("skyLightIntensity"), Sky);
            Obj->TryGetNumberField(TEXT("bloomIntensity"), Bloom);
            Obj->TryGetNumberField(TEXT("autoExposureBias"), Bias);
            Obj->TryGetNumberField(TEXT("ambientOcclusionIntensity"), AO);
            Obj->TryGetNumberField(TEXT("vignetteIntensity"), Vig);
            Obj->TryGetNumberField(TEXT("colorGradingSaturation"), Sat);
            Obj->TryGetNumberField(TEXT("chemicalVeil"), Veil);
            P.FogDensity = static_cast<float>(D);
            P.FogHeightFalloff = static_cast<float>(H);
            P.FogStartDistance = static_cast<float>(S);
            P.DirectionalLightLux = static_cast<float>(Lux);
            P.SkyLightIntensity = static_cast<float>(Sky);
            P.BloomIntensity = static_cast<float>(Bloom);
            P.AutoExposureBias = static_cast<float>(Bias);
            P.AmbientOcclusionIntensity = static_cast<float>(AO);
            P.VignetteIntensity = static_cast<float>(Vig);
            P.ColorGradingSaturation = static_cast<float>(Sat);
            P.ChemicalVeil = static_cast<float>(Veil);
            const TArray<TSharedPtr<FJsonValue>>* Dir = nullptr;
            if (Obj->TryGetArrayField(TEXT("directionalLightColor"), Dir)) P.DirectionalLightColor = BWAtmoJson::Color(Dir, P.DirectionalLightColor);
            const TArray<TSharedPtr<FJsonValue>>* Gain = nullptr;
            if (Obj->TryGetArrayField(TEXT("colorGradingGain"), Gain)) P.ColorGradingGain = BWAtmoJson::Color(Gain, P.ColorGradingGain);
            Atmospheres.Add(P);
        }
    }

    const TArray<TSharedPtr<FJsonValue>>* ScalArr = nullptr;
    if (Root->TryGetArrayField(TEXT("scalability"), ScalArr) && ScalArr)
    {
        for (const TSharedPtr<FJsonValue>& Value : *ScalArr)
        {
            const TSharedPtr<FJsonObject> Obj = Value->AsObject();
            if (!Obj.IsValid()) continue;
            FBWScalabilityProfile P;
            FString TierName;
            Obj->TryGetStringField(TEXT("tier"), TierName);
            P.Tier = BWAtmoJson::TierFromString(TierName);
            double Res = P.ResolutionScale, Shadow = P.ShadowQuality, Fx = P.EffectsQuality, PP = P.PostProcessQuality, Fol = P.FoliageQuality, View = P.ViewDistanceScale, Chem = P.ChemicalFxScale;
            Obj->TryGetNumberField(TEXT("resolutionScale"), Res);
            Obj->TryGetNumberField(TEXT("shadowQuality"), Shadow);
            Obj->TryGetNumberField(TEXT("effectsQuality"), Fx);
            Obj->TryGetNumberField(TEXT("postProcessQuality"), PP);
            Obj->TryGetNumberField(TEXT("foliageQuality"), Fol);
            Obj->TryGetNumberField(TEXT("viewDistanceScale"), View);
            Obj->TryGetNumberField(TEXT("chemicalFxScale"), Chem);
            P.ResolutionScale = static_cast<float>(Res);
            P.ShadowQuality = static_cast<float>(Shadow);
            P.EffectsQuality = static_cast<float>(Fx);
            P.PostProcessQuality = static_cast<float>(PP);
            P.FoliageQuality = static_cast<float>(Fol);
            P.ViewDistanceScale = static_cast<float>(View);
            P.ChemicalFxScale = static_cast<float>(Chem);
            bool Lumen = P.bAllowLumen, Nanite = P.bAllowNanite, MobileFwd = P.bMobileForwardPreferred;
            Obj->TryGetBoolField(TEXT("allowLumen"), Lumen);
            Obj->TryGetBoolField(TEXT("allowNanite"), Nanite);
            Obj->TryGetBoolField(TEXT("mobileForwardPreferred"), MobileFwd);
            P.bAllowLumen = Lumen;
            P.bAllowNanite = Nanite;
            P.bMobileForwardPreferred = MobileFwd;
            double Cascades = P.MaxShadowCascades;
            Obj->TryGetNumberField(TEXT("maxShadowCascades"), Cascades);
            P.MaxShadowCascades = static_cast<int32>(Cascades);
            Scalability.Add(P);
        }
    }

    if (Atmospheres.Num() == 0 || Scalability.Num() == 0)
    {
        OutError = TEXT("Atmosphere JSON missing atmospheres or scalability entries");
        return false;
    }
    OutError.Reset();
    return true;
}

bool UBlackwaterAtmosphereLibrary::FindAtmosphere(FName Id, FBWAtmosphereProfile& OutProfile) const
{
    for (const FBWAtmosphereProfile& P : Atmospheres)
    {
        if (P.Id == Id)
        {
            OutProfile = P;
            return true;
        }
    }
    return false;
}

bool UBlackwaterAtmosphereLibrary::FindScalability(EBWGraphicsQualityTier Tier, FBWScalabilityProfile& OutProfile) const
{
    for (const FBWScalabilityProfile& P : Scalability)
    {
        if (P.Tier == Tier)
        {
            OutProfile = P;
            return true;
        }
    }
    return false;
}

void UBlackwaterAtmosphereLibrary::ApplyAtmosphereToPostProcess(FPostProcessSettings& Settings, const FBWAtmosphereProfile& Profile, float QualityScale)
{
    const float Q = FMath::Clamp(QualityScale, 0.f, 1.f);
    Settings.bOverride_BloomIntensity = true;
    Settings.BloomIntensity = Profile.BloomIntensity * FMath::Lerp(0.4f, 1.f, Q);

    Settings.bOverride_AutoExposureBias = true;
    Settings.AutoExposureBias = Profile.AutoExposureBias;

    Settings.bOverride_AmbientOcclusionIntensity = true;
    Settings.AmbientOcclusionIntensity = Profile.AmbientOcclusionIntensity * Q;

    Settings.bOverride_VignetteIntensity = true;
    Settings.VignetteIntensity = Profile.VignetteIntensity;

    Settings.bOverride_ColorSaturation = true;
    Settings.ColorSaturation = FVector4(Profile.ColorGradingSaturation, Profile.ColorGradingSaturation, Profile.ColorGradingSaturation, 1.f);

    Settings.bOverride_ColorGain = true;
    Settings.ColorGain = FVector4(Profile.ColorGradingGain.R, Profile.ColorGradingGain.G, Profile.ColorGradingGain.B, 1.f);

    // Chemical veil: slight green lift + contrast for OZ-13 zones.
    if (Profile.ChemicalVeil > 0.f)
    {
        Settings.bOverride_SceneColorTint = true;
        const float V = Profile.ChemicalVeil * Q;
        Settings.SceneColorTint = FLinearColor(1.f - 0.08f * V, 1.f + 0.05f * V, 1.f - 0.12f * V);
    }
}

void UBlackwaterAtmosphereLibrary::ApplyScalabilityCVars(const FBWScalabilityProfile& Profile)
{
    auto SetFloat = [](const TCHAR* Name, float Value)
    {
        if (IConsoleVariable* Var = IConsoleManager::Get().FindConsoleVariable(Name))
        {
            Var->Set(Value, ECVF_SetByCode);
        }
    };
    auto SetInt = [](const TCHAR* Name, int32 Value)
    {
        if (IConsoleVariable* Var = IConsoleManager::Get().FindConsoleVariable(Name))
        {
            Var->Set(Value, ECVF_SetByCode);
        }
    };

    SetFloat(TEXT("r.ScreenPercentage"), Profile.ResolutionScale * 100.f);
    SetFloat(TEXT("sg.ShadowQuality"), Profile.ShadowQuality * 3.f);
    SetFloat(TEXT("sg.EffectsQuality"), Profile.EffectsQuality * 3.f);
    SetFloat(TEXT("sg.PostProcessQuality"), Profile.PostProcessQuality * 3.f);
    SetFloat(TEXT("sg.FoliageQuality"), Profile.FoliageQuality * 3.f);
    SetFloat(TEXT("sg.ViewDistanceQuality"), Profile.ViewDistanceScale * 3.f);
    SetFloat(TEXT("r.ViewDistanceScale"), Profile.ViewDistanceScale);
    SetInt(TEXT("r.Shadow.CSM.MaxCascades"), Profile.MaxShadowCascades);
    SetInt(TEXT("r.Nanite.ProjectEnabled"), Profile.bAllowNanite ? 1 : 0);
    SetInt(TEXT("r.DynamicGlobalIlluminationMethod"), Profile.bAllowLumen ? 1 : 0);
    SetInt(TEXT("r.ReflectionMethod"), Profile.bAllowLumen ? 1 : 0);
}
