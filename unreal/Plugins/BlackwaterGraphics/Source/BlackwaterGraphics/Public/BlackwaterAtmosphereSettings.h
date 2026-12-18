#pragma once

#include "CoreMinimal.h"
#include "Engine/Scene.h"
#include "UObject/Object.h"
#include "BlackwaterAtmosphereSettings.generated.h"

UENUM(BlueprintType)
enum class EBWGraphicsQualityTier : uint8
{
    MobileLow UMETA(DisplayName="Mobile Low"),
    MobileMedium UMETA(DisplayName="Mobile Medium"),
    DesktopHigh UMETA(DisplayName="Desktop High"),
    DesktopEpic UMETA(DisplayName="Desktop Epic")
};

/** Atmosphere + post-process targets for surface night, lab, and chemical caves. */
USTRUCT(BlueprintType)
struct BLACKWATERGRAPHICS_API FBWAtmosphereProfile
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    FName Id = TEXT("surface_day");

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    FLinearColor FogInscattering = FLinearColor(0.55f, 0.62f, 0.68f);

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float FogDensity = 0.012f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float FogHeightFalloff = 0.2f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float FogStartDistance = 800.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    FLinearColor DirectionalLightColor = FLinearColor(1.f, 0.96f, 0.88f);

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float DirectionalLightLux = 8.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float SkyLightIntensity = 1.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float BloomIntensity = 0.35f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float AutoExposureBias = 0.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float AmbientOcclusionIntensity = 0.45f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float VignetteIntensity = 0.28f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float ColorGradingSaturation = 0.92f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    FLinearColor ColorGradingGain = FLinearColor(1.f, 1.f, 1.f);

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    float ChemicalVeil = 0.f;
};

USTRUCT(BlueprintType)
struct BLACKWATERGRAPHICS_API FBWScalabilityProfile
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    EBWGraphicsQualityTier Tier = EBWGraphicsQualityTier::MobileMedium;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float ResolutionScale = 0.85f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float ShadowQuality = 0.5f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float EffectsQuality = 0.6f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float PostProcessQuality = 0.55f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float FoliageQuality = 0.5f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float ViewDistanceScale = 0.75f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    bool bAllowLumen = false;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    bool bAllowNanite = false;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    bool bMobileForwardPreferred = true;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    int32 MaxShadowCascades = 2;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Scalability")
    float ChemicalFxScale = 0.7f;
};

UCLASS(BlueprintType)
class BLACKWATERGRAPHICS_API UBlackwaterAtmosphereLibrary : public UObject
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintCallable, Category="Blackwater|Atmosphere")
    bool LoadProfilesFromJson(const FString& Json, FString& OutError);

    UFUNCTION(BlueprintPure, Category="Blackwater|Atmosphere")
    bool FindAtmosphere(FName Id, FBWAtmosphereProfile& OutProfile) const;

    UFUNCTION(BlueprintPure, Category="Blackwater|Atmosphere")
    bool FindScalability(EBWGraphicsQualityTier Tier, FBWScalabilityProfile& OutProfile) const;

    UFUNCTION(BlueprintCallable, Category="Blackwater|Atmosphere")
    static void ApplyAtmosphereToPostProcess(FPostProcessSettings& Settings, const FBWAtmosphereProfile& Profile, float QualityScale = 1.f);

    UFUNCTION(BlueprintCallable, Category="Blackwater|Atmosphere")
    static void ApplyScalabilityCVars(const FBWScalabilityProfile& Profile);

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    TArray<FBWAtmosphereProfile> Atmospheres;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|Atmosphere")
    TArray<FBWScalabilityProfile> Scalability;
};
