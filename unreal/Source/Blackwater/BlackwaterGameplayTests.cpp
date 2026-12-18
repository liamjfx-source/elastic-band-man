#include "BlackwaterCharacter.h"
#include "AshwickPreview.h"
#include "BlackwaterBuildPiece.h"
#include "BlackwaterEconomy.h"
#include "BlackwaterPreviewGameplay.h"
#include "BlackwaterPreviewSave.h"
#include "BlackwaterStarterRecipes.h"
#include "BlackwaterVisuals.h"
#include "ElasticBandVisual.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SceneCaptureComponent2D.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/DirectionalLight.h"
#include "Engine/ExponentialHeightFog.h"
#include "Engine/PostProcessVolume.h"
#include "Engine/SkyLight.h"
#include "Engine/TextureRenderTarget2D.h"
#include "Engine/World.h"
#include "EngineUtils.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "HAL/FileManager.h"
#include "ImageUtils.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/App.h"
#include "Misc/Guid.h"
#include "Misc/ScopeExit.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "ShaderCompiler.h"

#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"

struct FBWGameplayTestAccess
{
    static USpringArmComponent* CameraArm(ABlackwaterCharacter* C) { return C->CameraArm; }
    static UCameraComponent* FollowCamera(ABlackwaterCharacter* C) { return C->FollowCamera; }
    static UStaticMeshComponent* PrototypeVisual(ABlackwaterCharacter* C) { return C->PrototypeVisual; }
    static UElasticBandVisual* ElasticVisual(ABlackwaterCharacter* C) { return C->ElasticVisual; }
    static TMap<FName, int32>& Resources(ABlackwaterCharacter* C) { return C->Resources; }
    static TMap<FName, int32>& BaseStock(ABlackwaterCharacter* C) { return C->BaseStock; }
    static TMap<FName, int32>& DismantledCounts(ABlackwaterCharacter* C) { return C->DismantledCounts; }
    static TArray<TObjectPtr<ABWBuildPiece>>& BuiltPieces(ABlackwaterCharacter* C) { return C->BuiltPieces; }
    static bool VisitedInterior(const ABlackwaterCharacter* C) { return C->bVisitedInterior; }
    static int32 CollectedPiles(const ABlackwaterCharacter* C) { return C->CollectedPiles; }
    static int32 BuildIndex(const ABlackwaterCharacter* C) { return C->BuildIndex; }
    static int32 BuildTurn(const ABlackwaterCharacter* C) { return C->BuildTurn; }

    static void Interact(ABlackwaterCharacter* C) { C->Interact(); }
    static void CraftHammer(ABlackwaterCharacter* C) { C->CraftHammer(); }
    static void CraftAxe(ABlackwaterCharacter* C) { C->CraftAxe(); }
    static void CraftPickaxe(ABlackwaterCharacter* C) { C->CraftPickaxe(); }
    static void CraftShovel(ABlackwaterCharacter* C) { C->CraftShovel(); }
    static void CycleBuild(ABlackwaterCharacter* C) { C->CycleBuild(); }
    static void RotateBuild(ABlackwaterCharacter* C) { C->RotateBuild(); }
    static void PlaceBuild(ABlackwaterCharacter* C) { C->PlaceBuild(); }
    static void DepositSupplies(ABlackwaterCharacter* C) { C->DepositSupplies(); }
    static void WithdrawSupplies(ABlackwaterCharacter* C) { C->WithdrawSupplies(); }
    static void DismantleBuild(ABlackwaterCharacter* C) { C->DismantleBuild(); }
    static void SetTestSlot(ABlackwaterCharacter* C,const FString& Slot) { C->PreviewTestSlot=Slot; }
    static void SavePreview(ABlackwaterCharacter* C) { C->SavePreview(); }
    static void LoadPreview(ABlackwaterCharacter* C) { C->LoadPreview(); }
    static void StartStretch(ABlackwaterCharacter* C) { C->StartStretch(); }
    static void ReleaseStretch(ABlackwaterCharacter* C) { C->ReleaseStretch(); }
    static void StartRun(ABlackwaterCharacter* C) { C->StartRun(); }
    static void StopRun(ABlackwaterCharacter* C) { C->StopRun(); }
    static void Zoom(ABlackwaterCharacter* C, float V) { C->Zoom(V); }
};

namespace
{
struct FScopedTestWorld
{
    UWorld* World = nullptr;
    FWorldContext* Context = nullptr;

    FScopedTestWorld()
    {
        World = UWorld::CreateWorld(EWorldType::Game, false, TEXT("BWTestWorld"));
        if (World)
        {
            Context = &GEngine->CreateNewWorldContext(EWorldType::Game);
            Context->SetCurrentWorld(World);
            World->InitializeActorsForPlay(FURL());
            World->GetWorldSettings()->NotifyBeginPlay();
            World->GetWorldSettings()->NotifyMatchStarted();
            World->BeginPlay();
        }
    }

    ~FScopedTestWorld()
    {
        if (World)
        {
            World->EndPlay(EEndPlayReason::Destroyed);
            World->DestroyWorld(false);
            if (GEngine)
            {
                GEngine->DestroyWorldContext(World);
            }
            World = nullptr;
        }
    }
};

void GroundCharacterAt(ABlackwaterCharacter* Player, const FVector& Location)
{
    Player->SetActorLocation(Location, false, nullptr, ETeleportType::TeleportPhysics);
    Player->GetCharacterMovement()->SetMovementMode(MOVE_Walking);
    Player->GetCharacterMovement()->StopMovementImmediately();
}

ABWPreviewInteractable* FindFirstInteractable(UWorld* World, EBWPreviewKind Kind, FName Resource = NAME_None, const FString& LabelPrefix = FString())
{
    for (TActorIterator<ABWPreviewInteractable> It(World); It; ++It)
    {
        ABWPreviewInteractable* Item = *It;
        if (!IsValid(Item) || Item->bConsumed || Item->Kind != Kind) continue;
        if (!Resource.IsNone() && Item->Resource != Resource) continue;
        if (!LabelPrefix.IsEmpty() && !Item->Label.StartsWith(LabelPrefix)) continue;
        return Item;
    }
    return nullptr;
}
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWCatalogAndRecipesTest, "Blackwater.Gameplay.CatalogAndRecipes",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWCatalogAndRecipesTest::RunTest(const FString& Parameters)
{
    const FString CatalogPath = FPaths::ConvertRelativePathToFull(
        FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/BrowserGameplayCatalog.json")));
    FString JsonText;
    TestTrue(TEXT("BrowserGameplayCatalog.json exists and reads"), FFileHelper::LoadFileToString(JsonText, *CatalogPath));

    TSharedPtr<FJsonObject> Root;
    const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(JsonText);
    TestTrue(TEXT("Catalog JSON parses"), FJsonSerializer::Deserialize(Reader, Root) && Root.IsValid());
    if (!Root.IsValid()) return false;

    const TArray<TSharedPtr<FJsonValue>>* Recipes = nullptr;
    const TArray<TSharedPtr<FJsonValue>>* BuildEntries = nullptr;
    TestTrue(TEXT("Catalog has recipes array"), Root->TryGetArrayField(TEXT("recipes"), Recipes) && Recipes);
    TestTrue(TEXT("Catalog has structures array"), Root->TryGetArrayField(TEXT("structures"), BuildEntries) && BuildEntries);
    if (!Recipes || !BuildEntries) return false;

    TestEqual(TEXT("20 canonical recipes preserved"), Recipes->Num(), 20);
    TestEqual(TEXT("18 canonical build entries preserved"), BuildEntries->Num(), 18);

    // Verify all 4 native starter recipes match catalog costs.
    for (const FBWStarterRecipe& Native : BWStarterRecipes)
    {
        bool bMatched = false;
        for (const TSharedPtr<FJsonValue>& Val : *Recipes)
        {
            const TSharedPtr<FJsonObject> Obj = Val->AsObject();
            if (!Obj.IsValid()) continue;
            FString Id;
            if (!Obj->TryGetStringField(TEXT("id"), Id) || Id != Native.Id) continue;
            const TSharedPtr<FJsonObject>* CostObj = nullptr;
            TestTrue(FString::Printf(TEXT("Recipe %s has cost"), Native.Id), Obj->TryGetObjectField(TEXT("cost"), CostObj) && CostObj);
            if (CostObj && CostObj->IsValid())
            {
                double W = 0, S = 0;
                (*CostObj)->TryGetNumberField(TEXT("wood"), W);
                (*CostObj)->TryGetNumberField(TEXT("stone"), S);
                TestEqual(FString::Printf(TEXT("%s wood cost matches"), Native.Id), FMath::RoundToInt(W), Native.Wood);
                TestEqual(FString::Printf(TEXT("%s stone cost matches"), Native.Id), FMath::RoundToInt(S), Native.Stone);
                bMatched = true;
            }
        }
        TestTrue(FString::Printf(TEXT("Native starter recipe %s exists in catalog"), Native.Id), bMatched);
    }

    // Verify all 8 native build pieces match catalog costs.
    for (const FBWBuildDefinition& Native : BWBuildDefinitions)
    {
        bool bMatched = false;
        for (const TSharedPtr<FJsonValue>& Val : *BuildEntries)
        {
            const TSharedPtr<FJsonObject> Obj = Val->AsObject();
            if (!Obj.IsValid()) continue;
            FString Id;
            if (!Obj->TryGetStringField(TEXT("id"), Id) || Id != Native.Id) continue;
            const TSharedPtr<FJsonObject>* CostObj = nullptr;
            TestTrue(FString::Printf(TEXT("Build %s has cost"), Native.Id), Obj->TryGetObjectField(TEXT("cost"), CostObj) && CostObj);
            if (CostObj && CostObj->IsValid())
            {
                double W = 0, S = 0, M = 0;
                (*CostObj)->TryGetNumberField(TEXT("wood"), W);
                (*CostObj)->TryGetNumberField(TEXT("stone"), S);
                (*CostObj)->TryGetNumberField(TEXT("metal"), M);
                TestEqual(FString::Printf(TEXT("%s wood cost matches"), Native.Id), FMath::RoundToInt(W), Native.Wood);
                TestEqual(FString::Printf(TEXT("%s stone cost matches"), Native.Id), FMath::RoundToInt(S), Native.Stone);
                TestEqual(FString::Printf(TEXT("%s metal cost matches"), Native.Id), FMath::RoundToInt(M), Native.Metal);
                double WM = 0, DM = 0, HM = 0;
                if (Obj->TryGetNumberField(TEXT("widthM"), WM)) TestEqual(FString::Printf(TEXT("%s width cm"), Native.Id), float(WM * 100.0), Native.W, 0.1f);
                if (Obj->TryGetNumberField(TEXT("depthM"), DM)) TestEqual(FString::Printf(TEXT("%s depth cm"), Native.Id), float(DM * 100.0), Native.D, 0.1f);
                if (Obj->TryGetNumberField(TEXT("heightM"), HM)) TestEqual(FString::Printf(TEXT("%s height cm"), Native.Id), float(HM * 100.0), Native.H, 0.1f);
                bMatched = true;
            }
        }
        TestTrue(FString::Printf(TEXT("Native build piece %s exists in catalog"), Native.Id), bMatched);
    }
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWCharacterAndVisualTest, "Blackwater.Gameplay.CharacterAndVisual",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWCharacterAndVisualTest::RunTest(const FString& Parameters)
{
    FScopedTestWorld Env;
    TestNotNull(TEXT("Test world created"), Env.World);
    if (!Env.World) return false;

    FActorSpawnParameters Spawn;
    Spawn.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    ABlackwaterCharacter* Player = Env.World->SpawnActor<ABlackwaterCharacter>(FVector(0, 0, 200.f), FRotator::ZeroRotator, Spawn);
    TestNotNull(TEXT("Character spawned"), Player);
    if (!Player) return false;

    // Verify Elastic Band Man original mesh/animation/texture load in Editor.
    UElasticBandVisual* Visual = FBWGameplayTestAccess::ElasticVisual(Player);
    UStaticMeshComponent* Proto = FBWGameplayTestAccess::PrototypeVisual(Player);
    TestNotNull(TEXT("ElasticBandVisual attached"), Visual);
    TestTrue(TEXT("Original Elastic Band Man mesh/clips/texture loaded"), Visual && Visual->LoadOriginal());
    TestTrue(TEXT("ElasticBandVisual visible"), Visual && Visual->IsVisible());
    TestFalse(TEXT("Prototype sphere hidden once original mesh loads"), Proto && Proto->IsVisible());
    TestTrue(TEXT("Procedural mesh section created"), Visual && Visual->GetNumSections() >= 1);

    // Verify run toggle and zoom clamps.
    TestEqual(TEXT("Default walk speed 450"), Player->GetCharacterMovement()->MaxWalkSpeed, 450.f);
    FBWGameplayTestAccess::StartRun(Player);
    TestEqual(TEXT("Run speed 750"), Player->GetCharacterMovement()->MaxWalkSpeed, 750.f);
    FBWGameplayTestAccess::StopRun(Player);
    TestEqual(TEXT("Walk speed restored 450"), Player->GetCharacterMovement()->MaxWalkSpeed, 450.f);

    FBWGameplayTestAccess::Zoom(Player, 100.f);
    TestEqual(TEXT("Zoom min clamp 180"), FBWGameplayTestAccess::CameraArm(Player)->TargetArmLength, 180.f);
    FBWGameplayTestAccess::Zoom(Player, -100.f);
    TestEqual(TEXT("Zoom max clamp 2800"), FBWGameplayTestAccess::CameraArm(Player)->TargetArmLength, 2800.f);

    // Verify charged stretch bounce launches upward and forward when grounded.
    Player->GetCharacterMovement()->SetMovementMode(MOVE_Walking);
    FBWGameplayTestAccess::StartStretch(Player);
    Env.World->Tick(LEVELTICK_All, 0.5f);
    FBWGameplayTestAccess::ReleaseStretch(Player);
    TestTrue(TEXT("Stretch launch applies upward Z impulse"), Player->GetCharacterMovement()->PendingLaunchVelocity.Z >= 500.f);
    TestTrue(TEXT("Stretch launch applies forward XY impulse"), Player->GetCharacterMovement()->PendingLaunchVelocity.Size2D() >= 400.f);
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWWorldAndSurvivalLoopTest, "Blackwater.Gameplay.WorldAndSurvivalLoop",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWWorldAndSurvivalLoopTest::RunTest(const FString& Parameters)
{
    FScopedTestWorld Env;
    TestNotNull(TEXT("Test world created"), Env.World);
    if (!Env.World) return false;

    const FVector Origin(0.f, 0.f, 0.f);
    BlackwaterSpawnAshwickPreview(Env.World, Origin);
    Env.World->Tick(LEVELTICK_All, 0.016f);

    // Count interactables and verify deterministic unique pickup IDs.
    int32 ResourceCount = 0, ClaimCount = 0, TravelCount = 0;
    TSet<FName> UniquePickupIds;
    for (TActorIterator<ABWPreviewInteractable> It(Env.World); It; ++It)
    {
        ABWPreviewInteractable* Item = *It;
        if (Item->Kind == EBWPreviewKind::Resource)
        {
            ++ResourceCount;
            TestFalse(TEXT("Pickup has non-None PersistentId"), Item->PersistentId.IsNone());
            TestFalse(TEXT("Pickup PersistentId is unique"), UniquePickupIds.Contains(Item->PersistentId));
            UniquePickupIds.Add(Item->PersistentId);
        }
        else if (Item->Kind == EBWPreviewKind::Claim) ++ClaimCount;
        else if (Item->Kind == EBWPreviewKind::Travel) ++TravelCount;
    }
    TestEqual(TEXT("33 claimable sites (22 Ashwick + 11 Blackwater)"), ClaimCount, 33);
    TestEqual(TEXT("12 travel markers (6 entrances + 6 returns)"), TravelCount, 12);
    TestEqual(TEXT("53 resource pickups spawned (3 starter + 22 Ashwick + 22 Blackwater + 6 bands)"), ResourceCount, 53);

    FActorSpawnParameters Spawn;
    Spawn.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    ABlackwaterCharacter* Player = Env.World->SpawnActor<ABlackwaterCharacter>(Origin + FVector(0, 0, 120.f), FRotator::ZeroRotator, Spawn);
    TestNotNull(TEXT("Character spawned"), Player);
    if (!Player) return false;

    // Step 1: Reject crafting hammer with 0 supplies.
    FBWGameplayTestAccess::CraftHammer(Player);
    TestFalse(TEXT("Hammer rejected without supplies"), Player->HasHammer());

    // Step 2: Collect enough wood and stone piles via real Interact().
    const FName Wood(TEXT("wood")), Stone(TEXT("stone")), Metal(TEXT("metal")), Bands(TEXT("bands"));
    for (int32 i = 0; i < 2; ++i)
    {
        ABWPreviewInteractable* W = FindFirstInteractable(Env.World, EBWPreviewKind::Resource, Wood);
        TestNotNull(TEXT("Found unconsumed wood pickup"), W);
        if (W)
        {
            GroundCharacterAt(Player, W->GetActorLocation() + FVector(0, 0, 45.f));
            TestTrue(TEXT("Interaction prompt visible for wood"), Player->InteractionPrompt().Contains(TEXT("Collect")));
            FBWGameplayTestAccess::Interact(Player);
            TestTrue(TEXT("Wood pickup marked consumed"), W->bConsumed);
        }
        ABWPreviewInteractable* S = FindFirstInteractable(Env.World, EBWPreviewKind::Resource, Stone);
        TestNotNull(TEXT("Found unconsumed stone pickup"), S);
        if (S)
        {
            GroundCharacterAt(Player, S->GetActorLocation() + FVector(0, 0, 45.f));
            FBWGameplayTestAccess::Interact(Player);
            TestTrue(TEXT("Stone pickup marked consumed"), S->bConsumed);
        }
    }
    TestEqual(TEXT("Collected 6 wood"), Player->ResourceCount(Wood), 6);
    TestEqual(TEXT("Collected 6 stone"), Player->ResourceCount(Stone), 6);
    TestEqual(TEXT("Collected 4 piles"), FBWGameplayTestAccess::CollectedPiles(Player), 4);

    // Step 3: Craft all 4 starter tools (total cost: 4 wood, 6 stone).
    FBWGameplayTestAccess::CraftHammer(Player);
    TestTrue(TEXT("Hammer crafted"), Player->HasHammer());
    TestTrue(TEXT("Starter tool hammer tracked"), Player->HasStarterTool(FName(TEXT("hammer"))));
    const int32 WoodAfterHammer = Player->ResourceCount(Wood);
    FBWGameplayTestAccess::CraftHammer(Player);
    TestEqual(TEXT("Duplicate hammer craft does not spend resources"), Player->ResourceCount(Wood), WoodAfterHammer);

    FBWGameplayTestAccess::CraftAxe(Player);
    TestTrue(TEXT("Stone axe crafted"), Player->HasStarterTool(FName(TEXT("stone_axe"))));
    FBWGameplayTestAccess::CraftPickaxe(Player);
    TestTrue(TEXT("Stone pickaxe crafted"), Player->HasStarterTool(FName(TEXT("stone_pickaxe"))));
    FBWGameplayTestAccess::CraftShovel(Player);
    TestTrue(TEXT("Stone shovel crafted"), Player->HasStarterTool(FName(TEXT("shovel"))));
    TestEqual(TEXT("Remaining wood after all 4 tools is 2"), Player->ResourceCount(Wood), 2);
    TestEqual(TEXT("Remaining stone after all 4 tools is 0"), Player->ResourceCount(Stone), 0);

    // Step 4: Claim a base and verify second claim rejected.
    ABWPreviewInteractable* FirstClaim = FindFirstInteractable(Env.World, EBWPreviewKind::Claim);
    TestNotNull(TEXT("Found claimable site"), FirstClaim);
    if (FirstClaim)
    {
        GroundCharacterAt(Player, FirstClaim->GetActorLocation() + FVector(0, 0, 45.f));
        FBWGameplayTestAccess::Interact(Player);
        TestEqual(TEXT("Claimed base matches marker"), Player->BaseName(), FirstClaim->Label);
        TestTrue(TEXT("Player isAtBase near claimed marker"), Player->IsAtBase());
    }
    ABWPreviewInteractable* OtherClaim = nullptr;
    for (TActorIterator<ABWPreviewInteractable> It(Env.World); It; ++It)
    {
        if (It->Kind == EBWPreviewKind::Claim && It->Label != Player->BaseName()) { OtherClaim = *It; break; }
    }
    if (OtherClaim)
    {
        GroundCharacterAt(Player, OtherClaim->GetActorLocation() + FVector(0, 0, 45.f));
        FBWGameplayTestAccess::Interact(Player);
        TestNotEqual(TEXT("Second base claim rejected"), Player->BaseName(), OtherClaim->Label);
    }

    // Step 5: Travel into underground chamber, collect bands, and return to surface.
    ABWPreviewInteractable* Entrance = FindFirstInteractable(Env.World, EBWPreviewKind::Travel, NAME_None, TEXT("Enter "));
    TestNotNull(TEXT("Found underground entrance"), Entrance);
    if (Entrance)
    {
        GroundCharacterAt(Player, Entrance->GetActorLocation() + FVector(0, 0, 45.f));
        FBWGameplayTestAccess::Interact(Player);
        TestTrue(TEXT("Underground objective completed on entry"), FBWGameplayTestAccess::VisitedInterior(Player));
        TestTrue(TEXT("Player teleported underground (Z < -1500)"), Player->GetActorLocation().Z < -1500.f);

        ABWPreviewInteractable* BandPickup = FindFirstInteractable(Env.World, EBWPreviewKind::Resource, Bands);
        TestNotNull(TEXT("Found underground bands pickup"), BandPickup);
        if (BandPickup)
        {
            GroundCharacterAt(Player, BandPickup->GetActorLocation() + FVector(0, 0, 45.f));
            FBWGameplayTestAccess::Interact(Player);
            TestEqual(TEXT("Collected 5 bands"), Player->ResourceCount(Bands), 5);
        }

        // Return to surface via nearest Return marker.
        ABWPreviewInteractable* ReturnMarker = nullptr;
        double BestD = DBL_MAX;
        for (TActorIterator<ABWPreviewInteractable> It(Env.World); It; ++It)
        {
            if (It->Kind == EBWPreviewKind::Travel && It->Label == TEXT("Return to surface"))
            {
                const double D = FVector::DistSquared(Player->GetActorLocation(), It->GetActorLocation());
                if (D < BestD) { BestD = D; ReturnMarker = *It; }
            }
        }
        TestNotNull(TEXT("Found return marker"), ReturnMarker);
        if (ReturnMarker)
        {
            GroundCharacterAt(Player, ReturnMarker->GetActorLocation() + FVector(0, 0, 45.f));
            FBWGameplayTestAccess::Interact(Player);
            TestTrue(TEXT("Player returned to surface (Z > -100)"), Player->GetActorLocation().Z > -100.f);
        }
    }
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWConstructionStorageSaveTest, "Blackwater.Gameplay.ConstructionStorageReclaimAndSave",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWConstructionStorageSaveTest::RunTest(const FString& Parameters)
{
    const FString SlotName=FString(TEXT("Blackwater_Automation_"))+FGuid::NewGuid().ToString(EGuidFormats::Digits);
    ON_SCOPE_EXIT { UGameplayStatics::DeleteGameInSlot(SlotName, 0); };

    FScopedTestWorld Env;
    TestNotNull(TEXT("Test world created"), Env.World);
    if (!Env.World) return false;

    const FVector Origin(0.f, 0.f, 0.f);
    BlackwaterSpawnAshwickPreview(Env.World, Origin);
    Env.World->Tick(LEVELTICK_All, 0.016f);

    FActorSpawnParameters Spawn;
    Spawn.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    ABlackwaterCharacter* Player = Env.World->SpawnActor<ABlackwaterCharacter>(Origin + FVector(0, 0, 120.f), FRotator::ZeroRotator, Spawn);
    TestNotNull(TEXT("Character spawned"), Player);
    if (!Player) return false;

    const FName Wood(TEXT("wood")), Stone(TEXT("stone")), Metal(TEXT("metal")), Bands(TEXT("bands"));

    FBWGameplayTestAccess::SetTestSlot(Player,SlotName);

    // Collect enough real pickups so v6 economy validation passes faithfully.
    // All 8 build pieces + hammer total: 16W, 11S, 4M. Collect 8 wood piles (24W), 5 stone piles (15S), 3 metal piles (7M), 1 bands pile (5B).
    auto CollectN = [&](FName Key, int32 Count)
    {
        for (int32 i = 0; i < Count; ++i)
        {
            ABWPreviewInteractable* P = FindFirstInteractable(Env.World, EBWPreviewKind::Resource, Key);
            if (!P) break;
            GroundCharacterAt(Player, P->GetActorLocation() + FVector(0, 0, 45.f));
            FBWGameplayTestAccess::Interact(Player);
        }
    };
    CollectN(Wood, 8);
    CollectN(Stone, 5);
    CollectN(Metal, 3);
    CollectN(Bands, 1);

    TestTrue(TEXT("Collected >= 20 wood"), Player->ResourceCount(Wood) >= 20);
    TestTrue(TEXT("Collected >= 12 stone"), Player->ResourceCount(Stone) >= 12);
    TestTrue(TEXT("Collected >= 6 metal"), Player->ResourceCount(Metal) >= 6);
    TestEqual(TEXT("Collected 5 bands"), Player->ResourceCount(Bands), 5);

    // Craft hammer & claim a Blackwater base with wide open flat ground nearby (e.g. SUPERMARKET or FORESTER CABIN).
    FBWGameplayTestAccess::CraftHammer(Player);
    TestTrue(TEXT("Hammer crafted"), Player->HasHammer());

    ABWPreviewInteractable* BaseMarker = nullptr;
    for (TActorIterator<ABWPreviewInteractable> It(Env.World); It; ++It)
    {
        if (It->Kind == EBWPreviewKind::Claim && It->Label == TEXT("SUPERMARKET")) { BaseMarker = *It; break; }
    }
    TestNotNull(TEXT("Found SUPERMARKET claim marker"), BaseMarker);
    if (!BaseMarker) return false;

    const FVector BaseLoc = BaseMarker->GetActorLocation();
    GroundCharacterAt(Player, BaseLoc + FVector(0, 0, 45.f));
    FBWGameplayTestAccess::Interact(Player);
    TestEqual(TEXT("Claimed SUPERMARKET"), Player->BaseName(), FString(TEXT("SUPERMARKET")));

    // Test base storage (K deposit, J withdraw, bands stay in bag).
    const int32 BagWoodBefore = Player->ResourceCount(Wood);
    FBWGameplayTestAccess::DepositSupplies(Player);
    TestEqual(TEXT("Wood moved to BaseStock"), Player->StoredResourceCount(Wood), BagWoodBefore);
    TestEqual(TEXT("Bag wood emptied on deposit"), Player->ResourceCount(Wood), 0);
    TestEqual(TEXT("Bands stay in bag on deposit"), Player->ResourceCount(Bands), 5);
    TestEqual(TEXT("No bands in BaseStock"), Player->StoredResourceCount(Bands), 0);

    // Test remote deposit/withdraw rejection (>12 m away).
    GroundCharacterAt(Player, BaseLoc + FVector(1600.f, 0.f, 45.f));
    TestFalse(TEXT("IsAtBase false at 16m"), Player->IsAtBase());
    FBWGameplayTestAccess::WithdrawSupplies(Player);
    TestEqual(TEXT("Withdraw rejected remotely"), Player->ResourceCount(Wood), 0);

    // Return to base and place pieces using BaseStock directly (verifies bag-first + base stock spending!).
    // Supermarket claim marker is at Z=63.6m; asphalt road center is at Z=68m (X=+440 cm).
    // Facing East (+Y, Yaw=90) places 3m along the open asphalt road at Z=68m with zero walls or curbs.
    GroundCharacterAt(Player, FVector(BaseLoc.X + 440.f, BaseLoc.Y - 300.f, Origin.Z + 95.f));
    TestTrue(TEXT("IsAtBase true on road south of SUPERMARKET"), Player->IsAtBase());

    // Place wall (index 0) paying from BaseStock.
    Player->SetActorRotation(FRotator(0.f, 90.f, 0.f));
    FBWGameplayTestAccess::PlaceBuild(Player);
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() != 1)
    {
        AddError(FString::Printf(TEXT("PlaceBuild wall failed: %s"), *Player->SurvivalNotice()));
    }
    TestEqual(TEXT("Placed 1st piece (wall) from BaseStock"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 1);
    TestEqual(TEXT("BaseStock deducted 3 wood for wall"), Player->StoredResourceCount(Wood), BagWoodBefore - 3);

    // Verify overlapping placement at exact same spot is rejected.
    FBWGameplayTestAccess::PlaceBuild(Player);
    TestEqual(TEXT("Overlapping placement rejected"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 1);

    // Verify rotation (R) and cycling (B) through lamp (light) and open doorway (doorway).
    FBWGameplayTestAccess::RotateBuild(Player);
    TestEqual(TEXT("BuildTurn rotated to 1 (90 deg)"), FBWGameplayTestAccess::BuildTurn(Player), 1);

    // Cycle to index 3 (light / Lamp) and place further down the open road.
    for (int32 i = 0; i < 3; ++i) FBWGameplayTestAccess::CycleBuild(Player);
    TestEqual(TEXT("Selected index 3 (Lamp)"), FBWGameplayTestAccess::BuildIndex(Player), 3);
    GroundCharacterAt(Player, FVector(BaseLoc.X + 440.f, BaseLoc.Y + 100.f, Origin.Z + 95.f));
    FBWGameplayTestAccess::PlaceBuild(Player);
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() != 2)
    {
        AddError(FString::Printf(TEXT("PlaceBuild lamp failed: %s"), *Player->SurvivalNotice()));
    }
    TestEqual(TEXT("Placed 2nd piece (Lamp)"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 2);
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() == 2)
    {
        ABWBuildPiece* LampPiece = FBWGameplayTestAccess::BuiltPieces(Player)[1];
        TestNotNull(TEXT("Lamp piece spawns UPointLightComponent"), LampPiece->FindComponentByClass<UPointLightComponent>());
    }

    // Cycle to index 6 (doorway / Open doorway) and place west along the open road.
    for (int32 i = 0; i < 3; ++i) FBWGameplayTestAccess::CycleBuild(Player);
    TestEqual(TEXT("Selected index 6 (Open doorway)"), FBWGameplayTestAccess::BuildIndex(Player), 6);
    GroundCharacterAt(Player, FVector(BaseLoc.X + 440.f, BaseLoc.Y - 700.f, Origin.Z + 95.f));
    FBWGameplayTestAccess::PlaceBuild(Player);
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() != 3)
    {
        AddError(FString::Printf(TEXT("PlaceBuild doorway failed: %s"), *Player->SurvivalNotice()));
    }
    TestEqual(TEXT("Placed 3rd piece (Open doorway)"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 3);
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() == 3)
    {
        TArray<UStaticMeshComponent*> Meshes;
        FBWGameplayTestAccess::BuiltPieces(Player)[2]->GetComponents<UStaticMeshComponent>(Meshes);
        TestEqual(TEXT("Open doorway has 3 structural parts (2 jambs + lintel)"), Meshes.Num(), 3);
    }

    // Verify airborne placement is rejected.
    Player->GetCharacterMovement()->SetMovementMode(MOVE_Falling);
    FBWGameplayTestAccess::PlaceBuild(Player);
    TestEqual(TEXT("Airborne placement rejected"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 3);

    // Verify airborne SavePreview is rejected.
    UGameplayStatics::DeleteGameInSlot(SlotName, 0);
    FBWGameplayTestAccess::SavePreview(Player);
    TestFalse(TEXT("Airborne SavePreview rejected"), UGameplayStatics::DoesSaveGameExist(SlotName, 0));

    // Reclaim the first wall with DismantleBuild (X): aim camera directly at wall center within 2.5m.
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() < 1) return false;
    ABWBuildPiece* FirstWall = FBWGameplayTestAccess::BuiltPieces(Player)[0];
    const FVector WallCenter = FirstWall->GetActorLocation() + FVector(0, 0, 120.f);
    GroundCharacterAt(Player, WallCenter - FVector(150.f, 0.f, 30.f));
    UCameraComponent* Cam = FBWGameplayTestAccess::FollowCamera(Player);
    Cam->SetWorldLocationAndRotation(WallCenter - FVector(180.f, 0.f, 0.f), FVector(1.f, 0.f, 0.f).Rotation());
    const int32 WoodBeforeReclaim = Player->ResourceCount(Wood);
    FBWGameplayTestAccess::DismantleBuild(Player);
    if (FBWGameplayTestAccess::BuiltPieces(Player).Num() != 2)
    {
        AddError(FString::Printf(TEXT("DismantleBuild failed: %s"), *Player->SurvivalNotice()));
    }
    TestEqual(TEXT("Wall destroyed on reclaim"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 2);
    TestEqual(TEXT("Reclaim refunds exactly +1 wood"), Player->ResourceCount(Wood), WoodBeforeReclaim + 1);
    TestEqual(TEXT("DismantledCounts records wall reclaim"), FBWGameplayTestAccess::DismantledCounts(Player).FindRef(FName(TEXT("wall"))), 1);

    // Save grounded state (P) -> isolated v6 slot.
    const FVector SavedLoc = Player->GetActorLocation();
    const int32 SavedBagWood = Player->ResourceCount(Wood);
    const int32 SavedBaseWood = Player->StoredResourceCount(Wood);
    const int32 SavedCollected = FBWGameplayTestAccess::CollectedPiles(Player);
    FBWGameplayTestAccess::SavePreview(Player);
    TestTrue(TEXT("Grounded v6 SavePreview succeeded"), UGameplayStatics::DoesSaveGameExist(SlotName, 0));

    // Mutate state after saving: withdraw stock, collect an extra unconsumed pickup, move away.
    FBWGameplayTestAccess::WithdrawSupplies(Player);
    ABWPreviewInteractable* ExtraPickup = FindFirstInteractable(Env.World, EBWPreviewKind::Resource, Wood);
    TestNotNull(TEXT("Found extra pickup to test restoration"), ExtraPickup);
    if (ExtraPickup)
    {
        GroundCharacterAt(Player, ExtraPickup->GetActorLocation() + FVector(0, 0, 45.f));
        FBWGameplayTestAccess::Interact(Player);
        TestTrue(TEXT("Extra pickup consumed before load"), ExtraPickup->bConsumed);
    }

    // Load v6 save (L) and verify complete restoration.
    FBWGameplayTestAccess::LoadPreview(Player);
    TestEqual(TEXT("Bag wood restored"), Player->ResourceCount(Wood), SavedBagWood);
    TestEqual(TEXT("Base wood restored"), Player->StoredResourceCount(Wood), SavedBaseWood);
    TestEqual(TEXT("Collected pile count restored"), FBWGameplayTestAccess::CollectedPiles(Player), SavedCollected);
    TestEqual(TEXT("Built piece count restored to 2"), FBWGameplayTestAccess::BuiltPieces(Player).Num(), 2);
    TestEqual(TEXT("Dismantled wall counter restored"), FBWGameplayTestAccess::DismantledCounts(Player).FindRef(FName(TEXT("wall"))), 1);
    TestTrue(TEXT("Saved position restored"), FVector::Dist(Player->GetActorLocation(), SavedLoc) < 10.f);
    if (ExtraPickup)
    {
        TestFalse(TEXT("Unconsumed pickup restored visible after load"), ExtraPickup->bConsumed);
    }
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWVisualsAndAtmosphereTest, "Blackwater.Visuals.PBRAndAtmosphereRig",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWVisualsAndAtmosphereTest::RunTest(const FString& Parameters)
{
    FScopedTestWorld Env;
    TestNotNull(TEXT("Test world created"), Env.World);
    if (!Env.World) return false;

    // Verify all 12 PBR surface kinds create valid MIDs with distinct roughness/metallic/emissive defaults.
    for (uint8 i = 0; i <= static_cast<uint8>(EBWSurfaceKind::ChemicalOZ13); ++i)
    {
        const EBWSurfaceKind Kind = static_cast<EBWSurfaceKind>(i);
        UMaterialInstanceDynamic* Mid = BlackwaterCreateSurfaceMID(Env.World, Kind, FLinearColor(0.4f, 0.7f, 0.3f, 1.f));
        TestNotNull(FString::Printf(TEXT("Created PBR MID for surface kind %d"), i), Mid);
    }
    const FBWSurfaceDefaults AsphaltDef = BlackwaterSurfaceDefaults(EBWSurfaceKind::WetAsphalt);
    const FBWSurfaceDefaults BrickDef = BlackwaterSurfaceDefaults(EBWSurfaceKind::MatteBrick);
    const FBWSurfaceDefaults MetalDef = BlackwaterSurfaceDefaults(EBWSurfaceKind::IndustrialMetal);
    const FBWSurfaceDefaults ChemDef = BlackwaterSurfaceDefaults(EBWSurfaceKind::ChemicalOZ13);
    TestTrue(TEXT("Wet asphalt smoother than matte brick"), AsphaltDef.Roughness < BrickDef.Roughness - 0.4f);
    TestTrue(TEXT("Industrial metal is metallic"), MetalDef.Metallic > 0.7f);
    TestTrue(TEXT("OZ-13 chemical pool is emissive and animated"), ChemDef.EmissiveStrength > 1.f && ChemDef.bAnimatedRipples);

    // Spawn AshwickPreview + atmosphere rig and verify idempotency and local practical lights.
    BlackwaterSpawnAshwickPreview(Env.World, FVector::ZeroVector);
    BlackwaterEnsureAtmosphereRig(Env.World, FVector::ZeroVector); // Second call must not duplicate.

    auto CountActors = [&](UClass* Cls)
    {
        int32 N = 0;
        for (TActorIterator<AActor> It(Env.World, Cls); It; ++It) ++N;
        return N;
    };
    TestEqual(TEXT("Exactly 1 DirectionalLight"), CountActors(ADirectionalLight::StaticClass()), 1);
    TestEqual(TEXT("Exactly 1 SkyAtmosphere"), CountActors(ASkyAtmosphere::StaticClass()), 1);
    TestEqual(TEXT("Exactly 1 SkyLight"), CountActors(ASkyLight::StaticClass()), 1);
    TestEqual(TEXT("Exactly 1 ExponentialHeightFog"), CountActors(AExponentialHeightFog::StaticClass()), 1);
    TestEqual(TEXT("Exactly 1 PostProcessVolume"), CountActors(APostProcessVolume::StaticClass()), 1);

    int32 PointLightCount = 0;
    for (TActorIterator<AActor> It(Env.World); It; ++It)
    {
        TArray<UPointLightComponent*> Lights;
        It->GetComponents<UPointLightComponent>(Lights);
        PointLightCount += Lights.Num();
    }
    // 10 Ashwick streetlamps + 1 Crown Pub + 4 Blackwater lamps + 4 Lab A fluorescents + 3 OZ-13 cave pools + 6 underground chambers = 28.
    TestTrue(TEXT("At least 25 practical world lights spawned (streetlamps, lab, OZ-13, chambers)"), PointLightCount >= 25);
    return true;
}

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWCaptureGPUTest, "Blackwater.Visuals.CaptureGPU",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)
bool FBWCaptureGPUTest::RunTest(const FString& Parameters)
{
    if (!FApp::CanEverRender())
    {
        AddInfo(TEXT("Skipping GPU render capture under NullRHI."));
        return true;
    }

    FScopedTestWorld Env;
    TestNotNull(TEXT("GPU test world created"), Env.World);
    if (!Env.World) return false;

    FActorSpawnParameters Spawn;
    Spawn.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
    const FVector Origin(0.f, 0.f, 0.f);

    // Simulate Liam's Untitled PIE outliner: preexisting lights with crushed lower-hemisphere fill.
    // Ashwick's atmosphere retune must fix these in place (not skip).
    if (ADirectionalLight* PreSun = Env.World->SpawnActor<ADirectionalLight>(Origin + FVector(0, 0, 2500.f), FRotator(-50.f, 10.f, 0.f), Spawn))
    {
        if (UDirectionalLightComponent* Comp = Cast<UDirectionalLightComponent>(PreSun->GetLightComponent()))
        {
            Comp->SetIntensity(1.0f);
        }
    }
    if (ASkyLight* PreSky = Env.World->SpawnActor<ASkyLight>(Origin + FVector(0, 0, 1800.f), FRotator::ZeroRotator, Spawn))
    {
        if (USkyLightComponent* Comp = PreSky->GetLightComponent())
        {
            Comp->bLowerHemisphereIsBlack = true;
            Comp->SetIntensity(0.35f);
        }
    }
    Env.World->SpawnActor<ASkyAtmosphere>(Origin, FRotator::ZeroRotator, Spawn);
    Env.World->SpawnActor<AExponentialHeightFog>(Origin + FVector(0, 0, 200.f), FRotator::ZeroRotator, Spawn);
    if (APostProcessVolume* PrePP = Env.World->SpawnActor<APostProcessVolume>(Origin, FRotator::ZeroRotator, Spawn))
    {
        PrePP->bUnbound = true;
    }

    BlackwaterSpawnAshwickPreview(Env.World, Origin);

    // Confirm retune lifted crushed skylight fill.
    bool bSkyFillOk = false;
    for (TActorIterator<ASkyLight> It(Env.World); It; ++It)
    {
        if (USkyLightComponent* Comp = It->GetLightComponent())
        {
            bSkyFillOk = !Comp->bLowerHemisphereIsBlack && Comp->Intensity >= 1.0f;
            break;
        }
    }
    TestTrue(TEXT("Atmosphere retuned preexisting SkyLight (lower hemisphere fill)"), bSkyFillOk);

    auto Pos = [&](float X, float Z, float H) { return Origin + FVector((Z - 97.f) * 100.f, (X + 134.f) * 100.f, H * 100.f); };

    // Spawn Elastic Band Man on the Ashwick high street facing the camera at a 3/4 sunlit angle.
    ABlackwaterCharacter* Player = Env.World->SpawnActor<ABlackwaterCharacter>(Pos(-148.f, 68.f, 0.98f), FRotator(0.f, 25.f, 0.f), Spawn);
    TestNotNull(TEXT("Character spawned for GPU render"), Player);

    // Wait for all programmatic PBR / Elastic Band Man shaders to finish compiling on GPU.
    if (GShaderCompilingManager)
    {
        GShaderCompilingManager->FinishAllCompilation();
    }
    for (int32 i = 0; i < 6; ++i)
    {
        Env.World->Tick(LEVELTICK_All, 0.033f);
    }
    USkyLightComponent::UpdateSkyCaptureContents(Env.World);

    UTextureRenderTarget2D* RT = NewObject<UTextureRenderTarget2D>(Env.World);
    RT->RenderTargetFormat = RTF_RGBA8_SRGB;
    RT->InitAutoFormat(1280, 720);
    RT->UpdateResourceImmediate(true);

    AActor* CamActor = Env.World->SpawnActor<AActor>(FVector::ZeroVector, FRotator::ZeroRotator, Spawn);
    USceneCaptureComponent2D* Capture = NewObject<USceneCaptureComponent2D>(CamActor);
    CamActor->SetRootComponent(Capture);
    Capture->TextureTarget = RT;
    Capture->CaptureSource = ESceneCaptureSource::SCS_FinalColorLDR;
    Capture->bCaptureEveryFrame = false;
    Capture->bCaptureOnMovement = false;
    Capture->bAlwaysPersistRenderingState = true;
    Capture->FOVAngle = 68.f;
    Capture->RegisterComponent();

    const FString OutDir = FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("Screenshots/BlackwaterGPU")));
    IFileManager::Get().MakeDirectory(*OutDir, true);

    struct FShot { const TCHAR* File; FVector Eye; FVector Target; };
    const FShot Shots[] = {
        { TEXT("01_ashwick_street.png"),       Pos(-135.f, 68.f, 3.2f),     Pos(-162.f, 58.f, 3.6f) },
        { TEXT("02_elastic_band_man.png"),     Pos(-146.2f, 69.5f, 1.38f),  Pos(-148.f, 68.f, 1.05f) },
        { TEXT("03_blackwater_forest.png"),    Pos(-12.f, 48.f, 3.4f),      Pos(-13.f, 36.f, 2.2f) },
        { TEXT("04_oz13_cave_lab.png"),        Pos(1.5f, -33.f, 2.2f),      Pos(-4.5f, -54.f, 0.8f) },
        // Stationary vs moving street frames for QA-02 smear check (same target, shifted eye).
        { TEXT("05_qa02_street_stationary.png"), Pos(-138.f, 70.f, 2.8f),   Pos(-155.f, 60.f, 2.4f) },
        { TEXT("06_qa02_street_moving.png"),     Pos(-132.f, 74.f, 2.9f),   Pos(-155.f, 60.f, 2.4f) },
    };

    for (const FShot& S : Shots)
    {
        const FRotator LookRot = (S.Target - S.Eye).Rotation();
        CamActor->SetActorLocationAndRotation(S.Eye, LookRot);
        // Prime scene capture shaders, wait for any newly queued permutations, then capture settled frame.
        Capture->CaptureScene();
        if (GShaderCompilingManager)
        {
            GShaderCompilingManager->FinishAllCompilation();
        }
        Env.World->SendAllEndOfFrameUpdates();
        Env.World->Tick(LEVELTICK_All, 0.033f);
        Capture->CaptureScene();

        const FString FilePath = FPaths::Combine(OutDir, S.File);
        TUniquePtr<FArchive> Ar(IFileManager::Get().CreateFileWriter(*FilePath));
        TestTrue(FString::Printf(TEXT("Created writer for %s"), S.File), Ar.IsValid());
        if (Ar.IsValid())
        {
            const bool bOk = FImageUtils::ExportRenderTarget2DAsPNG(RT, *Ar);
            Ar->Close();
            TestTrue(FString::Printf(TEXT("Exported %s"), S.File), bOk);
            const int64 Bytes = IFileManager::Get().FileSize(*FilePath);
            TestTrue(FString::Printf(TEXT("%s has substantial PNG payload (>10 KB)"), S.File), Bytes > 10000);
        }
    }
    return true;
}

#endif
