#include "BlackwaterGraphicsSubsystem.h"
#include "BlackwaterChemicalPoolComponent.h"
#include "BlackwaterMaterialLibrary.h"
#include "Engine/PostProcessVolume.h"
#include "Engine/World.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"

void UBlackwaterGraphicsSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
    Super::Initialize(Collection);
    MaterialLibrary = NewObject<UBlackwaterMaterialLibrary>(this);
    AtmosphereLibrary = NewObject<UBlackwaterAtmosphereLibrary>(this);
    FString Error;
    if (!LoadProjectCatalogs(Error))
    {
        UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: catalog load deferred (%s)"), *Error);
    }
}

void UBlackwaterGraphicsSubsystem::Deinitialize()
{
    ChemicalPools.Reset();
    RuntimeVolume = nullptr;
    AtmosphereLibrary = nullptr;
    MaterialLibrary = nullptr;
    Super::Deinitialize();
}

bool UBlackwaterGraphicsSubsystem::DoesSupportWorldType(const EWorldType::Type WorldType) const
{
    return WorldType == EWorldType::Game || WorldType == EWorldType::PIE || WorldType == EWorldType::Editor;
}

FString UBlackwaterGraphicsSubsystem::ResolveDataPath(const FString& RelativeUnderUnreal) const
{
    // Prefer project unreal/Data when running from the Blackwater.uproject tree.
    const FString ProjectCandidate = FPaths::Combine(FPaths::ProjectDir(), RelativeUnderUnreal);
    if (FPaths::FileExists(ProjectCandidate)) return ProjectCandidate;

    // Fallback: repo layout where uproject lives in unreal/ and Data is sibling.
    const FString Sibling = FPaths::Combine(FPaths::ProjectDir(), TEXT(".."), RelativeUnderUnreal);
    if (FPaths::FileExists(Sibling)) return FPaths::ConvertRelativePathToFull(Sibling);

    return ProjectCandidate;
}

bool UBlackwaterGraphicsSubsystem::LoadProjectCatalogs(FString& OutError)
{
    if (!MaterialLibrary || !AtmosphereLibrary)
    {
        OutError = TEXT("Libraries not constructed");
        return false;
    }

    const FString PbrPath = ResolveDataPath(TEXT("Data/Graphics/PBRMaterialCatalog.json"));
    FString PbrError;
    if (!MaterialLibrary->LoadFromJsonFile(PbrPath, PbrError))
    {
        OutError = PbrError;
        return false;
    }

    const FString AtmoPath = ResolveDataPath(TEXT("Data/Graphics/AtmosphereScalability.json"));
    FString Json;
    if (!FFileHelper::LoadFileToString(Json, *AtmoPath))
    {
        OutError = FString::Printf(TEXT("Missing %s"), *AtmoPath);
        return false;
    }
    FString AtmoError;
    if (!AtmosphereLibrary->LoadProfilesFromJson(Json, AtmoError))
    {
        OutError = AtmoError;
        return false;
    }
    OutError.Reset();
    UE_LOG(LogTemp, Display, TEXT("BlackwaterGraphics: loaded %d PBR recipes and %d atmosphere profiles"),
        MaterialLibrary->GetRecipes().Num(), AtmosphereLibrary->Atmospheres.Num());
    return true;
}

void UBlackwaterGraphicsSubsystem::SetQualityTier(EBWGraphicsQualityTier Tier)
{
    ActiveTier = Tier;
    if (!AtmosphereLibrary) return;
    FBWScalabilityProfile Profile;
    if (!AtmosphereLibrary->FindScalability(Tier, Profile))
    {
        UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: missing scalability tier"));
        return;
    }
    UBlackwaterAtmosphereLibrary::ApplyScalabilityCVars(Profile);
    PushChemicalScalability(Profile.ChemicalFxScale);
    ApplyAtmosphereProfile(ActiveAtmosphere);
}

void UBlackwaterGraphicsSubsystem::EnsurePostProcessVolume()
{
    UWorld* World = GetWorld();
    if (!World) return;
    if (RuntimeVolume && IsValid(RuntimeVolume)) return;

    FActorSpawnParameters Params;
    Params.Name = TEXT("BW_RuntimePostProcess");
    Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    RuntimeVolume = World->SpawnActor<APostProcessVolume>(APostProcessVolume::StaticClass(), FTransform::Identity, Params);
    if (RuntimeVolume)
    {
        RuntimeVolume->bUnbound = true;
        RuntimeVolume->Priority = 10.f;
    }
}

void UBlackwaterGraphicsSubsystem::ApplyAtmosphereProfile(FName ProfileId)
{
    ActiveAtmosphere = ProfileId;
    if (!AtmosphereLibrary) return;
    FBWAtmosphereProfile Profile;
    if (!AtmosphereLibrary->FindAtmosphere(ProfileId, Profile))
    {
        UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: atmosphere profile %s not found"), *ProfileId.ToString());
        return;
    }

    EnsurePostProcessVolume();
    if (!RuntimeVolume) return;

    FBWScalabilityProfile Scal;
    float Quality = 1.f;
    if (AtmosphereLibrary->FindScalability(ActiveTier, Scal))
    {
        Quality = Scal.PostProcessQuality;
    }
    FPostProcessSettings& Settings = RuntimeVolume->Settings;
    UBlackwaterAtmosphereLibrary::ApplyAtmosphereToPostProcess(Settings, Profile, Quality);

    // Exponential height fog is typically a separate actor; expose density via PP film for now
    // and document that Dot/world maps should host ExponentialHeightFog matching profile fog* fields.
    RuntimeVolume->bEnabled = true;
}

void UBlackwaterGraphicsSubsystem::RegisterChemicalPool(UBlackwaterChemicalPoolComponent* Pool)
{
    if (!Pool) return;
    ChemicalPools.AddUnique(Pool);
    FBWScalabilityProfile Scal;
    float Scale = 0.7f;
    if (AtmosphereLibrary && AtmosphereLibrary->FindScalability(ActiveTier, Scal))
    {
        Scale = Scal.ChemicalFxScale;
    }
    Pool->ApplyScalability(Scale);
}

void UBlackwaterGraphicsSubsystem::PushChemicalScalability(float Scale)
{
    for (int32 I = ChemicalPools.Num() - 1; I >= 0; --I)
    {
        if (UBlackwaterChemicalPoolComponent* Pool = ChemicalPools[I].Get())
        {
            Pool->ApplyScalability(Scale);
        }
        else
        {
            ChemicalPools.RemoveAtSwap(I);
        }
    }
}
