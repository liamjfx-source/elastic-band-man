#include "BlackwaterCharacter.h"
#include "ElasticBandVisual.h"
#include "BlackwaterPreviewGameplay.h"
#include "BlackwaterPreviewSave.h"
#include "BlackwaterStarterRecipes.h"
#include "Kismet/GameplayStatics.h"
#include "EngineUtils.h"
#include "Components/CapsuleComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/InputComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "UObject/ConstructorHelpers.h"

ABlackwaterCharacter::ABlackwaterCharacter()
{
    bUseControllerRotationYaw = false;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    GetCharacterMovement()->RotationRate = FRotator(0.f, 540.f, 0.f);
    GetCharacterMovement()->MaxWalkSpeed = 450.f;
    GetCharacterMovement()->JumpZVelocity = 600.f;
    GetCharacterMovement()->AirControl = 0.35f;

    CameraArm = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraArm"));
    CameraArm->SetupAttachment(RootComponent);
    CameraArm->TargetArmLength = 620.f;
    CameraArm->SocketOffset = FVector(0.f, 0.f, 65.f);
    CameraArm->bUsePawnControlRotation = true;
    CameraArm->bDoCollisionTest = true;
    CameraArm->ProbeSize = 14.f;
    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraArm, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;

    // Temporary visual, not a replacement for the approved Elastic Band Man asset.
    PrototypeVisual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("PrototypeVisual"));
    PrototypeVisual->SetupAttachment(RootComponent);
    PrototypeVisual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    PrototypeVisual->SetRelativeScale3D(FVector(0.65f, 0.65f, 1.5f));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (SphereMesh.Succeeded()) PrototypeVisual->SetStaticMesh(SphereMesh.Object);
    ElasticVisual = CreateDefaultSubobject<UElasticBandVisual>(TEXT("ElasticBandVisual"));
    ElasticVisual->SetupAttachment(RootComponent);
}
void ABlackwaterCharacter::BeginPlay()
{
    Super::BeginPlay();
    if(ElasticVisual->LoadOriginal()) PrototypeVisual->SetVisibility(false);
}
void ABlackwaterCharacter::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis("MoveForward", this, &ABlackwaterCharacter::MoveForward);
    Input->BindAxis("MoveRight", this, &ABlackwaterCharacter::MoveRight);
    Input->BindAxis("Turn", this, &APawn::AddControllerYawInput);
    Input->BindAxis("LookUp", this, &APawn::AddControllerPitchInput);
    Input->BindAxis("Zoom", this, &ABlackwaterCharacter::Zoom);
    Input->BindAction("Jump", IE_Pressed, this, &ACharacter::Jump);
    Input->BindAction("Jump", IE_Released, this, &ACharacter::StopJumping);
    Input->BindAction("Run", IE_Pressed, this, &ABlackwaterCharacter::StartRun);
    Input->BindAction("Run", IE_Released, this, &ABlackwaterCharacter::StopRun);
    Input->BindAction("Stretch", IE_Pressed, this, &ABlackwaterCharacter::StartStretch);
    Input->BindAction("Stretch", IE_Released, this, &ABlackwaterCharacter::ReleaseStretch);
    Input->BindAction("Interact", IE_Pressed, this, &ABlackwaterCharacter::Interact);
    Input->BindAction("CraftHammer", IE_Pressed, this, &ABlackwaterCharacter::CraftHammer);
    Input->BindAction("CraftAxe", IE_Pressed, this, &ABlackwaterCharacter::CraftAxe);
    Input->BindAction("CraftPickaxe", IE_Pressed, this, &ABlackwaterCharacter::CraftPickaxe);
    Input->BindAction("CraftShovel", IE_Pressed, this, &ABlackwaterCharacter::CraftShovel);
    Input->BindAction("SavePreview", IE_Pressed, this, &ABlackwaterCharacter::SavePreview);
    Input->BindAction("LoadPreview", IE_Pressed, this, &ABlackwaterCharacter::LoadPreview);
}
void ABlackwaterCharacter::MoveForward(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
        AddMovementInput(FRotationMatrix(FRotator(0.f, Controller->GetControlRotation().Yaw, 0.f)).GetUnitAxis(EAxis::X), Value);
}
void ABlackwaterCharacter::MoveRight(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
        AddMovementInput(FRotationMatrix(FRotator(0.f, Controller->GetControlRotation().Yaw, 0.f)).GetUnitAxis(EAxis::Y), Value);
}
void ABlackwaterCharacter::Zoom(float Value)
{
    CameraArm->TargetArmLength = FMath::Clamp(CameraArm->TargetArmLength - Value * 85.f, 180.f, 2800.f);
}
void ABlackwaterCharacter::StartRun() { GetCharacterMovement()->MaxWalkSpeed = 750.f; }
void ABlackwaterCharacter::StopRun() { GetCharacterMovement()->MaxWalkSpeed = 450.f; }


void ABlackwaterCharacter::StartStretch()
{
    if(GetCharacterMovement()->IsMovingOnGround() && GetWorld()) StretchStarted=GetWorld()->GetTimeSeconds();
}
void ABlackwaterCharacter::ReleaseStretch()
{
    if(StretchStarted<0.f || !GetWorld()) return;
    const float Charge=FMath::Clamp((GetWorld()->GetTimeSeconds()-StretchStarted)/1.25f,0.f,1.f);
    StretchStarted=-1.f;
    if(!GetCharacterMovement()->IsMovingOnGround()) return;
    const FRotator View=Controller?Controller->GetControlRotation():GetActorRotation();
    const FVector Forward=FRotationMatrix(FRotator(0.f,View.Yaw,0.f)).GetUnitAxis(EAxis::X);
    LaunchCharacter(Forward*FMath::Lerp(450.f,1550.f,Charge)+FVector(0,0,FMath::Lerp(520.f,1050.f,Charge)),true,true);
}

int32 ABlackwaterCharacter::ResourceCount(FName Key) const { return Resources.FindRef(Key); }
void ABlackwaterCharacter::NotifySurvival(const FString& Message)
{
    Notice=Message;
    NoticeUntil=GetWorld()?GetWorld()->GetTimeSeconds()+4.f:0.f;
}
FString ABlackwaterCharacter::SurvivalNotice() const
{
    return GetWorld()&&GetWorld()->GetTimeSeconds()<NoticeUntil?Notice:FString();
}
ABWPreviewInteractable* ABlackwaterCharacter::FindInteraction() const
{
    if(!GetWorld())return nullptr;
    ABWPreviewInteractable* Best=nullptr;
    double Distance=230.0*230.0;
    for(TActorIterator<ABWPreviewInteractable> It(GetWorld());It;++It)
    {
        ABWPreviewInteractable* Item=*It;
        if(!IsValid(Item)||Item->IsActorBeingDestroyed()||Item->bConsumed)continue;
        const double D=FVector::DistSquared(GetActorLocation(),Item->GetActorLocation());
        if(D>=Distance)continue;
        FCollisionQueryParams Query;
        Query.AddIgnoredActor(this);
        Query.AddIgnoredActor(Item);
        if(GetWorld()->LineTraceTestByChannel(GetActorLocation(),Item->GetActorLocation(),ECC_Visibility,Query))continue;
        Best=Item;Distance=D;
    }
    return Best;
}
FString ABlackwaterCharacter::InteractionPrompt() const
{
    const ABWPreviewInteractable* Item=FindInteraction();
    if(!Item)return FString();
    if(Item->Kind==EBWPreviewKind::Resource)return FString::Printf(TEXT("E  Collect %s (+%d)"),*Item->Label,Item->Amount);
    if(Item->Kind==EBWPreviewKind::Claim)return FString::Printf(TEXT("E  Claim %s as base"),*Item->Label);
    return FString::Printf(TEXT("E  %s"),*Item->Label);
}
FString ABlackwaterCharacter::Objective() const
{
    if(CollectedPiles<3)return TEXT("01  Find and collect three supply piles");
    if(!bHammer)return TEXT("02  Craft a hammer (C): 1 wood + 1 stone");
    if(ClaimedBase.IsEmpty())return TEXT("03  Claim an abandoned building");
    if(!bVisitedInterior)return TEXT("04  Explore an underground entrance");
    return TEXT("Preview objectives complete — explore Blackwater and Ashwick");
}
void ABlackwaterCharacter::Interact()
{
    ABWPreviewInteractable* Item=FindInteraction();
    if(!Item){NotifySurvival(TEXT("Move closer to an interaction marker"));return;}
    if(Item->Kind==EBWPreviewKind::Resource)
    {
        Resources.FindOrAdd(Item->Resource)+=Item->Amount;
        ++CollectedPiles;
        NotifySurvival(FString::Printf(TEXT("Collected %d %s"),Item->Amount,*Item->Label));
        Item->SetConsumed(true);
        return;
    }
    if(Item->Kind==EBWPreviewKind::Claim)
    {
        if(ClaimedBase==Item->Label){NotifySurvival(TEXT("This is already your base"));return;}
        if(!ClaimedBase.IsEmpty()){NotifySurvival(TEXT("A base is already claimed in this preview"));return;}
        ClaimedBase=Item->Label;
        NotifySurvival(FString::Printf(TEXT("Base claimed: %s"),*ClaimedBase));
        return;
    }
    const FVector Target=Item->Destination+FVector(0,0,GetCapsuleComponent()->GetScaledCapsuleHalfHeight()+5.f);
    FCollisionQueryParams Query;
    Query.AddIgnoredActor(this);
    if(GetWorld()->OverlapBlockingTestByChannel(Target,FQuat::Identity,ECC_Pawn,
       FCollisionShape::MakeCapsule(GetCapsuleComponent()->GetScaledCapsuleRadius(),GetCapsuleComponent()->GetScaledCapsuleHalfHeight()),Query))
    {NotifySurvival(TEXT("Entrance blocked; travel cancelled"));return;}
    if(TeleportTo(Target,GetActorRotation(),false,false))
    {
        GetCharacterMovement()->StopMovementImmediately();
        StretchStarted=-1.f;
        if(Item->bEnterInterior)bVisitedInterior=true;
        NotifySurvival(Item->Label);
    }
}
bool ABlackwaterCharacter::HasStarterTool(FName Id) const
{
    return StarterTools.Contains(Id);
}
void ABlackwaterCharacter::CraftHammer(){CraftStarter(FName(TEXT("hammer")));}
void ABlackwaterCharacter::CraftAxe(){CraftStarter(FName(TEXT("stone_axe")));}
void ABlackwaterCharacter::CraftPickaxe(){CraftStarter(FName(TEXT("stone_pickaxe")));}
void ABlackwaterCharacter::CraftShovel(){CraftStarter(FName(TEXT("shovel")));}
void ABlackwaterCharacter::CraftStarter(FName Id)
{
    if(StarterTools.Contains(Id)){NotifySurvival(TEXT("Tool already crafted"));return;}
    const FBWStarterRecipe* Recipe=nullptr;
    for(const auto& Row:BWStarterRecipes)if(FName(Row.Id)==Id){Recipe=&Row;break;}
    if(!Recipe)return;
    const FName Wood(TEXT("wood")),Stone(TEXT("stone"));
    if(ResourceCount(Wood)<Recipe->Wood||ResourceCount(Stone)<Recipe->Stone)
    {NotifySurvival(FString::Printf(TEXT("%s requires %d wood and %d stone"),Recipe->Label,Recipe->Wood,Recipe->Stone));return;}
    Resources.FindOrAdd(Wood)-=Recipe->Wood;
    Resources.FindOrAdd(Stone)-=Recipe->Stone;
    StarterTools.Add(Id);
    bHammer=StarterTools.Contains(FName(TEXT("hammer")));
    NotifySurvival(FString::Printf(TEXT("Crafted %s"),Recipe->Label));
}

// Native local preview slot. Never touches browser storage.
namespace
{
    const FString BWPreviewSlot(TEXT("Blackwater_Unreal_Preview_v2"));

    bool GatherPreviewPickups(UWorld* World,TMap<FName,ABWPreviewInteractable*>& Out)
    {
        if(!World)return false;
        for(TActorIterator<ABWPreviewInteractable> It(World);It;++It)
        {
            ABWPreviewInteractable* Item=*It;
            if(!IsValid(Item)||Item->IsActorBeingDestroyed()||Item->Kind!=EBWPreviewKind::Resource)continue;
            if(Item->PersistentId.IsNone()||Out.Contains(Item->PersistentId))return false;
            Out.Add(Item->PersistentId,Item);
        }
        return Out.Num()>0;
    }
}
void ABlackwaterCharacter::SavePreview()
{
    TMap<FName,ABWPreviewInteractable*> Pickups;
    if(!GatherPreviewPickups(GetWorld(),Pickups))
    {NotifySurvival(TEXT("Preview save unavailable: world markers not ready"));return;}
    if(!GetCharacterMovement()->IsMovingOnGround())
    {NotifySurvival(TEXT("Land before saving"));return;}
    UBWPreviewSave* Save=Cast<UBWPreviewSave>(UGameplayStatics::CreateSaveGameObject(UBWPreviewSave::StaticClass()));
    if(!Save){NotifySurvival(TEXT("Could not create save"));return;}
    Save->MapName=UGameplayStatics::GetCurrentLevelName(this,true);
    Save->Resources=Resources;
    Save->ClaimedBase=ClaimedBase;
    Save->bHammer=bHammer;
    Save->StarterTools=StarterTools.Array();
    Save->bVisitedInterior=bVisitedInterior;
    Save->Position=GetActorLocation();
    Save->Rotation=GetActorRotation();
    for(const auto& Pair:Pickups)if(Pair.Value->bConsumed)Save->ConsumedPickups.Add(Pair.Key);
    const bool bSaved=UGameplayStatics::SaveGameToSlot(Save,BWPreviewSlot,0);
    NotifySurvival(bSaved?TEXT("Blackwater progress saved"):TEXT("Save failed; progress remains in this session"));
}
void ABlackwaterCharacter::LoadPreview()
{
    TMap<FName,ABWPreviewInteractable*> Pickups;
    if(!GatherPreviewPickups(GetWorld(),Pickups))
    {NotifySurvival(TEXT("Preview load unavailable: world markers not ready"));return;}
    if(!UGameplayStatics::DoesSaveGameExist(BWPreviewSlot,0))
    {NotifySurvival(TEXT("No preview save yet"));return;}
    const UBWPreviewSave* Save=Cast<UBWPreviewSave>(UGameplayStatics::LoadGameFromSlot(BWPreviewSlot,0));
    if(!Save||Save->SchemaVersion!=2||Save->MapName!=UGameplayStatics::GetCurrentLevelName(this,true)||
       Save->Position.ContainsNaN()||Save->Rotation.ContainsNaN())
    {NotifySurvival(TEXT("Incompatible preview save; current progress unchanged"));return;}
    TSet<FName> Consumed;
    TMap<FName,int32> ExpectedResources;
    for(const FName Id:Save->ConsumedPickups)
    {
        ABWPreviewInteractable* const* Item=Pickups.Find(Id);
        if(!Item||Consumed.Contains(Id))
        {NotifySurvival(TEXT("Save refers to invalid pickup IDs"));return;}
        Consumed.Add(Id);
        ExpectedResources.FindOrAdd((*Item)->Resource)+=(*Item)->Amount;
    }
    // Validate the entire provisional economy before changing either player or world state.
    TSet<FName> RestoredTools;
    const FName Wood(TEXT("wood")),Stone(TEXT("stone"));
    for(const FName Id:Save->StarterTools)
    {
        const FBWStarterRecipe* Recipe=nullptr;
        for(const auto& Row:BWStarterRecipes)if(FName(Row.Id)==Id){Recipe=&Row;break;}
        if(!Recipe||RestoredTools.Contains(Id)||ExpectedResources.FindRef(Wood)<Recipe->Wood||ExpectedResources.FindRef(Stone)<Recipe->Stone)
        {NotifySurvival(TEXT("Invalid saved crafting progress"));return;}
        ExpectedResources.FindOrAdd(Wood)-=Recipe->Wood;
        ExpectedResources.FindOrAdd(Stone)-=Recipe->Stone;
        RestoredTools.Add(Id);
    }
    if(Save->bHammer!=RestoredTools.Contains(FName(TEXT("hammer"))))
    {NotifySurvival(TEXT("Inconsistent saved tool state"));return;}
    for(const auto& Pair:Save->Resources)
        if(Pair.Value<0||!ExpectedResources.Contains(Pair.Key)||ExpectedResources.FindRef(Pair.Key)!=Pair.Value)
        {NotifySurvival(TEXT("Invalid saved inventory"));return;}
    for(const auto& Pair:ExpectedResources)
        if(Save->Resources.FindRef(Pair.Key)!=Pair.Value)
        {NotifySurvival(TEXT("Incomplete saved inventory"));return;}
    if(!Save->ClaimedBase.IsEmpty())
    {
        bool bKnown=false;
        for(TActorIterator<ABWPreviewInteractable> It(GetWorld());It;++It)
            if(IsValid(*It)&&It->Kind==EBWPreviewKind::Claim&&It->Label==Save->ClaimedBase){bKnown=true;break;}
        if(!bKnown){NotifySurvival(TEXT("Saved base no longer exists"));return;}
    }
    FCollisionQueryParams Query;
    Query.AddIgnoredActor(this);
    if(GetWorld()->OverlapBlockingTestByChannel(Save->Position+FVector(0,0,2.f),FQuat::Identity,ECC_Pawn,
       FCollisionShape::MakeCapsule(GetCapsuleComponent()->GetScaledCapsuleRadius(),GetCapsuleComponent()->GetScaledCapsuleHalfHeight()),Query))
    {NotifySurvival(TEXT("Saved position blocked; current progress unchanged"));return;}
    if(!TeleportTo(Save->Position+FVector(0,0,2.f),Save->Rotation,false,false))
    {NotifySurvival(TEXT("Could not restore saved position"));return;}
    GetCharacterMovement()->StopMovementImmediately();
    StretchStarted=-1.f;
    Resources=Save->Resources;
    ClaimedBase=Save->ClaimedBase;
    StarterTools=MoveTemp(RestoredTools);
    bHammer=Save->bHammer;
    bVisitedInterior=Save->bVisitedInterior;
    CollectedPiles=Consumed.Num();
    for(const auto& Pair:Pickups)Pair.Value->SetConsumed(Consumed.Contains(Pair.Key));
    NotifySurvival(TEXT("Blackwater progress restored"));
}
