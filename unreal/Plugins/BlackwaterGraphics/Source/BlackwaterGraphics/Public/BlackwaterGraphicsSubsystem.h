#pragma once

#include "CoreMinimal.h"
#include "Subsystems/WorldSubsystem.h"
#include "BlackwaterAtmosphereSettings.h"
#include "BlackwaterGraphicsSubsystem.generated.h"

class UBlackwaterMaterialLibrary;
class UBlackwaterAtmosphereLibrary;
class APostProcessVolume;
class UBlackwaterChemicalPoolComponent;

/**
 * World subsystem entry for BW-UE-GFX-01.
 * Loads text catalogs, applies atmosphere/post-process and scalability tiers.
 * Does not own world geometry (Dot) or gameplay rules (ChatGPT).
 */
UCLASS()
class BLACKWATERGRAPHICS_API UBlackwaterGraphicsSubsystem : public UWorldSubsystem
{
    GENERATED_BODY()
public:
    virtual void Initialize(FSubsystemCollectionBase& Collection) override;
    virtual void Deinitialize() override;
    virtual bool DoesSupportWorldType(const EWorldType::Type WorldType) const override;

    UFUNCTION(BlueprintCallable, Category="Blackwater|Graphics")
    bool LoadProjectCatalogs(FString& OutError);

    UFUNCTION(BlueprintCallable, Category="Blackwater|Graphics")
    void SetQualityTier(EBWGraphicsQualityTier Tier);

    UFUNCTION(BlueprintCallable, Category="Blackwater|Graphics")
    void ApplyAtmosphereProfile(FName ProfileId);

    UFUNCTION(BlueprintCallable, Category="Blackwater|Graphics")
    void RegisterChemicalPool(UBlackwaterChemicalPoolComponent* Pool);

    UFUNCTION(BlueprintPure, Category="Blackwater|Graphics")
    UBlackwaterMaterialLibrary* GetMaterialLibrary() const { return MaterialLibrary; }

    UFUNCTION(BlueprintPure, Category="Blackwater|Graphics")
    UBlackwaterAtmosphereLibrary* GetAtmosphereLibrary() const { return AtmosphereLibrary; }

    UFUNCTION(BlueprintPure, Category="Blackwater|Graphics")
    EBWGraphicsQualityTier GetActiveTier() const { return ActiveTier; }

protected:
    UPROPERTY()
    TObjectPtr<UBlackwaterMaterialLibrary> MaterialLibrary;

    UPROPERTY()
    TObjectPtr<UBlackwaterAtmosphereLibrary> AtmosphereLibrary;

    UPROPERTY()
    TObjectPtr<APostProcessVolume> RuntimeVolume;

    UPROPERTY()
    TArray<TWeakObjectPtr<UBlackwaterChemicalPoolComponent>> ChemicalPools;

    EBWGraphicsQualityTier ActiveTier = EBWGraphicsQualityTier::MobileMedium;
    FName ActiveAtmosphere = TEXT("surface_day");

    FString ResolveDataPath(const FString& RelativeUnderUnreal) const;
    void EnsurePostProcessVolume();
    void PushChemicalScalability(float Scale);
};
