#include "BlackwaterMaterialLibrary.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "UObject/ConstructorHelpers.h"

namespace BWMatJson
{
    static FLinearColor ColorFromArray(const TArray<TSharedPtr<FJsonValue>>* Arr, const FLinearColor& Fallback)
    {
        if (!Arr || Arr->Num() < 3) return Fallback;
        const float R = static_cast<float>((*Arr)[0]->AsNumber());
        const float G = static_cast<float>((*Arr)[1]->AsNumber());
        const float B = static_cast<float>((*Arr)[2]->AsNumber());
        const float A = Arr->Num() > 3 ? static_cast<float>((*Arr)[3]->AsNumber()) : 1.f;
        return FLinearColor(R, G, B, A);
    }

    static bool ParseRecipe(const TSharedPtr<FJsonObject>& Obj, FBWPbrMaterialRecipe& Out)
    {
        if (!Obj.IsValid()) return false;
        FString Id;
        if (!Obj->TryGetStringField(TEXT("id"), Id) || Id.IsEmpty()) return false;
        Out.Id = FName(*Id);
        const TArray<TSharedPtr<FJsonValue>>* Base = nullptr;
        if (Obj->TryGetArrayField(TEXT("baseColor"), Base)) Out.BaseColor = ColorFromArray(Base, Out.BaseColor);
        double Metallic = Out.Metallic, Roughness = Out.Roughness, Specular = Out.Specular, Opacity = Out.Opacity, EmissiveIntensity = Out.EmissiveIntensity;
        Obj->TryGetNumberField(TEXT("metallic"), Metallic);
        Obj->TryGetNumberField(TEXT("roughness"), Roughness);
        Obj->TryGetNumberField(TEXT("specular"), Specular);
        Obj->TryGetNumberField(TEXT("opacity"), Opacity);
        Obj->TryGetNumberField(TEXT("emissiveIntensity"), EmissiveIntensity);
        Out.Metallic = static_cast<float>(Metallic);
        Out.Roughness = static_cast<float>(Roughness);
        Out.Specular = static_cast<float>(Specular);
        Out.Opacity = static_cast<float>(Opacity);
        Out.EmissiveIntensity = static_cast<float>(EmissiveIntensity);
        const TArray<TSharedPtr<FJsonValue>>* Emissive = nullptr;
        if (Obj->TryGetArrayField(TEXT("emissive"), Emissive)) Out.Emissive = ColorFromArray(Emissive, Out.Emissive);
        bool TwoSided = Out.bTwoSided, Unlit = Out.bUnlit;
        Obj->TryGetBoolField(TEXT("twoSided"), TwoSided);
        Obj->TryGetBoolField(TEXT("unlit"), Unlit);
        Out.bTwoSided = TwoSided;
        Out.bUnlit = Unlit;
        Obj->TryGetStringField(TEXT("notes"), Out.Notes);
        return true;
    }
}

bool UBlackwaterMaterialLibrary::LoadFromJsonFile(const FString& AbsolutePath, FString& OutError)
{
    FString Json;
    if (!FFileHelper::LoadFileToString(Json, *AbsolutePath))
    {
        OutError = FString::Printf(TEXT("Failed to read %s"), *AbsolutePath);
        return false;
    }
    return LoadFromJsonString(Json, OutError);
}

bool UBlackwaterMaterialLibrary::LoadFromJsonString(const FString& Json, FString& OutError)
{
    TSharedPtr<FJsonObject> Root;
    const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Json);
    if (!FJsonSerializer::Deserialize(Reader, Root) || !Root.IsValid())
    {
        OutError = TEXT("Invalid JSON");
        return false;
    }
    FBWMaterialCatalog Next;
    double Schema = 1;
    Root->TryGetNumberField(TEXT("schemaVersion"), Schema);
    Next.SchemaVersion = static_cast<int32>(Schema);
    const TArray<TSharedPtr<FJsonValue>>* Materials = nullptr;
    if (!Root->TryGetArrayField(TEXT("materials"), Materials) || !Materials)
    {
        OutError = TEXT("Missing materials array");
        return false;
    }
    for (const TSharedPtr<FJsonValue>& Value : *Materials)
    {
        FBWPbrMaterialRecipe Recipe;
        if (!BWMatJson::ParseRecipe(Value->AsObject(), Recipe))
        {
            OutError = TEXT("Malformed material recipe");
            return false;
        }
        Next.Materials.Add(Recipe);
    }
    Catalog = MoveTemp(Next);
    OutError.Reset();
    return true;
}

bool UBlackwaterMaterialLibrary::FindRecipe(FName Id, FBWPbrMaterialRecipe& OutRecipe) const
{
    for (const FBWPbrMaterialRecipe& Recipe : Catalog.Materials)
    {
        if (Recipe.Id == Id)
        {
            OutRecipe = Recipe;
            return true;
        }
    }
    return false;
}

void UBlackwaterMaterialLibrary::ApplyRecipeToMid(UMaterialInstanceDynamic* Mid, const FBWPbrMaterialRecipe& Recipe)
{
    if (!Mid) return;
    Mid->SetVectorParameterValue(TEXT("BaseColor"), Recipe.BaseColor);
    Mid->SetScalarParameterValue(TEXT("Metallic"), Recipe.Metallic);
    Mid->SetScalarParameterValue(TEXT("Roughness"), Recipe.Roughness);
    Mid->SetScalarParameterValue(TEXT("Specular"), Recipe.Specular);
    Mid->SetVectorParameterValue(TEXT("EmissiveColor"), Recipe.Emissive);
    Mid->SetScalarParameterValue(TEXT("EmissiveIntensity"), Recipe.EmissiveIntensity);
    Mid->SetScalarParameterValue(TEXT("Opacity"), Recipe.Opacity);
}

UMaterialInstanceDynamic* UBlackwaterMaterialLibrary::CreateTransientInstance(UObject* WorldContext, FName RecipeId) const
{
    FBWPbrMaterialRecipe Recipe;
    if (!FindRecipe(RecipeId, Recipe)) return nullptr;

    UMaterialInterface* Master = MasterMaterial.Get();
    if (!Master)
    {
        // Soft path created by unreal/Scripts/Editor/bw_ue_gfx_01_create_assets.py
        Master = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Blackwater/Graphics/Materials/M_BW_PBR_Master.M_BW_PBR_Master"));
    }
    if (!Master)
    {
        UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: M_BW_PBR_Master missing; run editor create script"));
        return nullptr;
    }
    UMaterialInstanceDynamic* Mid = UMaterialInstanceDynamic::Create(Master, WorldContext);
    ApplyRecipeToMid(Mid, Recipe);
    return Mid;
}
