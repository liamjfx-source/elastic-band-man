#pragma once

#include "CoreMinimal.h"
#include "UObject/Object.h"
#include "BlackwaterMaterialLibrary.generated.h"

/** Text-diffable PBR recipe matching browser palette anchors (not cartoon). */
USTRUCT(BlueprintType)
struct BLACKWATERGRAPHICS_API FBWPbrMaterialRecipe
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    FName Id;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    FLinearColor BaseColor = FLinearColor(0.22f, 0.25f, 0.24f);

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    float Metallic = 0.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    float Roughness = 0.72f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    float Specular = 0.5f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    FLinearColor Emissive = FLinearColor::Black;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    float EmissiveIntensity = 0.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    float Opacity = 1.f;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    bool bTwoSided = false;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    bool bUnlit = false;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    FString Notes;
};

USTRUCT(BlueprintType)
struct BLACKWATERGRAPHICS_API FBWMaterialCatalog
{
    GENERATED_BODY()

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    int32 SchemaVersion = 1;

    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Blackwater|PBR")
    TArray<FBWPbrMaterialRecipe> Materials;
};

/**
 * Loads /Game-adjacent JSON recipes under unreal/Data/Graphics without requiring binary .uasset diffs.
 * Dot applies these recipes to placed meshes; Grok owns the recipe definitions.
 */
UCLASS(BlueprintType)
class BLACKWATERGRAPHICS_API UBlackwaterMaterialLibrary : public UObject
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintCallable, Category="Blackwater|PBR")
    bool LoadFromJsonFile(const FString& AbsolutePath, FString& OutError);

    UFUNCTION(BlueprintCallable, Category="Blackwater|PBR")
    bool LoadFromJsonString(const FString& Json, FString& OutError);

    UFUNCTION(BlueprintPure, Category="Blackwater|PBR")
    bool FindRecipe(FName Id, FBWPbrMaterialRecipe& OutRecipe) const;

    UFUNCTION(BlueprintPure, Category="Blackwater|PBR")
    const TArray<FBWPbrMaterialRecipe>& GetRecipes() const { return Catalog.Materials; }

    UFUNCTION(BlueprintCallable, Category="Blackwater|PBR")
    UMaterialInstanceDynamic* CreateTransientInstance(UObject* WorldContext, FName RecipeId) const;

    /** Applies scalar/vector parameters expected by M_BW_PBR_Master (created by editor script). */
    UFUNCTION(BlueprintCallable, Category="Blackwater|PBR")
    static void ApplyRecipeToMid(UMaterialInstanceDynamic* Mid, const FBWPbrMaterialRecipe& Recipe);

    static FString DefaultCatalogRelativePath() { return TEXT("Data/Graphics/PBRMaterialCatalog.json"); }

private:
    UPROPERTY()
    FBWMaterialCatalog Catalog;

    UPROPERTY()
    TObjectPtr<UMaterialInterface> MasterMaterial;
};
