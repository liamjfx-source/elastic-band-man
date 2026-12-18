#include "BlackwaterCharacter.h"
#include "ElasticBandVisual.h"
#include "BlackwaterPreviewGameplay.h"
#include "BlackwaterPreviewSave.h"
#include "BlackwaterStarterRecipes.h"
#include "BlackwaterBuildPiece.h"
#include "BlackwaterEconomy.h"
#include "BlackwaterIndustryRecipes.h"
#include "Kismet/GameplayStatics.h"
#include "EngineUtils.h"
#include "Components/CapsuleComponent.h"
#include "Components/PrimitiveComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/InputComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Engine/SkeletalMesh.h"
#include "Animation/AnimSequence.h"
#include "Animation/AnimSingleNodeInstance.h"
#include "BlackwaterVisuals.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "UObject/ConstructorHelpers.h"

ABlackwaterCharacter::ABlackwaterCharacter()
{
    PrimaryActorTick.bCanEverTick=true;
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
    // Keep independent native saves for the imported world; no fallback to the
    // prototype slot. Automation can still override this per character.
    if(GetWorld()&&GetWorld()->GetMapName().Contains(TEXT("NativeLooks_world")))
        PreviewTestSlot=GetWorld()->GetMapName().Contains(TEXT("NativeLooks_world_Dressed"))?TEXT("Blackwater_Unreal_DressedWorld_v6"):TEXT("Blackwater_Unreal_ImportedWorld_v6");
    if(!LoadHDVisual()&&ElasticVisual->LoadOriginal()) PrototypeVisual->SetVisibility(false);
}
bool ABlackwaterCharacter::LoadHDVisual()
{
    static const TCHAR* MeshPath=TEXT("/Game/BlackwaterCharacterPort/Tanglewraith_HD_Review/Mesh/SK_Tanglewraith.SK_Tanglewraith");
    static const TCHAR* WalkPath=TEXT("/Game/BlackwaterCharacterPort/Tanglewraith_HD_Review/Motion/A_Tanglewraith_Walk.A_Tanglewraith_Walk");
    static const TCHAR* RunPath=TEXT("/Game/BlackwaterCharacterPort/Tanglewraith_HD_Review/Motion/A_Tanglewraith_Run.A_Tanglewraith_Run");
    USkeletalMesh* Skin=LoadObject<USkeletalMesh>(nullptr,MeshPath,nullptr,LOAD_NoWarn);
    if(!Skin||!Skin->GetSkeleton())return false;
    HDWalk=LoadObject<UAnimSequence>(nullptr,WalkPath,nullptr,LOAD_NoWarn);
    HDRun=LoadObject<UAnimSequence>(nullptr,RunPath,nullptr,LOAD_NoWarn);
    if(!HDWalk||!HDRun||HDWalk->GetSkeleton()!=Skin->GetSkeleton()||HDRun->GetSkeleton()!=Skin->GetSkeleton())return false;
    const FBoxSphereBounds Bounds=Skin->GetImportedBounds();
    const float Height=2.f*Bounds.BoxExtent.Z;
    if(!FMath::IsFinite(Height)||Height<1.f)return false;
    const float Scale=190.f/Height;
    const FRotator Facing(0.f,-90.f,0.f);
    const FVector Centre=Facing.RotateVector(FVector(Bounds.Origin.X,Bounds.Origin.Y,0.f))*Scale;
    GetMesh()->SetSkeletalMeshAsset(Skin);
    GetMesh()->SetRelativeRotation(Facing);
    GetMesh()->SetRelativeScale3D(FVector(Scale));
    GetMesh()->SetRelativeLocation(FVector(-Centre.X,-Centre.Y,-GetCapsuleComponent()->GetScaledCapsuleHalfHeight()-(Bounds.Origin.Z-Bounds.BoxExtent.Z)*Scale));
    HDBaseScale=GetMesh()->GetRelativeScale3D();
    HDBaseLocation=GetMesh()->GetRelativeLocation();
    GetMesh()->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    GetMesh()->SetVisibility(true);
    GetMesh()->SetHiddenInGame(false);
    GetMesh()->SetAnimationMode(EAnimationMode::AnimationSingleNode);
    GetMesh()->VisibilityBasedAnimTickOption=EVisibilityBasedAnimTickOption::AlwaysTickPoseAndRefreshBones;
    GetMesh()->SetComponentTickEnabled(true);
    GetMesh()->bPauseAnims=false;
    GetMesh()->bNoSkeletonUpdate=false;
    GetMesh()->PlayAnimation(HDWalk,true);
    if(auto* Instance=GetMesh()->GetSingleNodeInstance())
        Instance->SetRootMotionMode(ERootMotionMode::IgnoreRootMotion);
    PrototypeVisual->SetVisibility(false);
    ElasticVisual->SetVisibility(false);
    ElasticVisual->SetComponentTickEnabled(false);
    bHDVisual=true;
    TickHDVisual();
    UE_LOG(LogTemp,Display,TEXT("Blackwater: imported HD Tanglewraith active; scale %.3f"),Scale);
    return true;
}
void ABlackwaterCharacter::TickHDVisual()
{
    if(!bHDVisual)return;
    const float Speed=GetVelocity().Size2D();
    // Only walk/run were supplied. Hold a locomotion pose for idle/air/ledge
    // rather than switching to the old character or claiming new clips.
    const uint8 Desired=(IsDefeated()||IsGripping()||GetCharacterMovement()->IsFalling()||Speed<12.f)?0:(Speed>520.f?2:1);
    if(Desired!=HDMotion)
    {
        HDMotion=Desired;
        GetMesh()->PlayAnimation(Desired==2?HDRun:HDWalk,true);
        if(auto* Instance=GetMesh()->GetSingleNodeInstance())
        {
            Instance->SetRootMotionMode(ERootMotionMode::IgnoreRootMotion);
            if(Desired==0)Instance->SetPosition(HDWalk->GetPlayLength()*.35f,false);
        }
    }
    // A small idle playback rate keeps the imported pose evaluated instead of freezing before the first skeletal update.
    GetMesh()->SetPlayRate(Desired==0?.08f:FMath::Clamp(Speed/(Desired==2?750.f:450.f),.35f,1.65f));
    const float Charge=StretchStarted>=0.f&&GetWorld()?FMath::Clamp((GetWorld()->GetTimeSeconds()-StretchStarted)/1.25f,0.f,1.f):0.f;
    // Keep the approved mesh, visibly compressing it for the charged elastic bounce.
    const FVector Shape(1.f+Charge*.16f,1.f+Charge*.16f,1.f-Charge*.28f);
    GetMesh()->SetRelativeScale3D(HDBaseScale*Shape);
    GetMesh()->SetRelativeLocation(HDBaseLocation-FVector(0,0,95.f*Charge*.28f));
}
void ABlackwaterCharacter::TickElasticArms()
{
    const bool bGrip=IsGripping();
    const bool bCharge=StretchStarted>=0.f;
    const float Now=GetWorld()?GetWorld()->GetTimeSeconds():0.f;
    const bool bRelease=Now-StretchReleasedAt<.26f;
    if(!bGrip&&!bCharge&&!bRelease)
    {
        for(const auto& Strand:ElasticArmStrands)if(Strand)Strand->SetVisibility(false);
        return;
    }
    if(ElasticArmStrands.IsEmpty())
    {
        UStaticMesh* Cylinder=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
        if(!Cylinder)return;
        const FLinearColor Colors[]={FLinearColor(1.f,.72f,.025f),FLinearColor(.95f,.035f,.02f),FLinearColor(.035f,.18f,1.f)};
        for(int32 I=0;I<6;++I)
        {
            UStaticMeshComponent* Strand=NewObject<UStaticMeshComponent>(this);
            AddInstanceComponent(Strand);Strand->SetupAttachment(RootComponent);
            Strand->SetMobility(EComponentMobility::Movable);
            Strand->SetStaticMesh(Cylinder);
            Strand->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Strand->SetCastShadow(false);
            if(auto* Mat=BlackwaterCreateSurfaceMID(Strand,EBWSurfaceKind::EmissiveSign,Colors[I%3],Cylinder->GetMaterial(0)))Strand->SetMaterial(0,Mat);
            Strand->RegisterComponent();ElasticArmStrands.Add(Strand);
        }
    }
    const FVector Side=GetActorRightVector();
    const FVector Forward=Controller?FRotator(0,Controller->GetControlRotation().Yaw,0).Vector():GetActorForwardVector();
    const float Charge=bCharge?FMath::Clamp((Now-StretchStarted)/1.25f,0.f,1.f):0.f;
    for(int32 Arm=0;Arm<2;++Arm)
    {
        const float Sign=Arm==0?-1.f:1.f;
        FVector Start=GetActorLocation()+Side*Sign*27.f+FVector(0,0,28);
        if(bHDVisual)
        {
            for(const TCHAR* Bone:Arm==0?TArray<const TCHAR*>{TEXT("hand_l"),TEXT("LeftHand"),TEXT("mixamorig:LeftHand"),TEXT("left_hand")}:TArray<const TCHAR*>{TEXT("hand_r"),TEXT("RightHand"),TEXT("mixamorig:RightHand"),TEXT("right_hand")})
                if(GetMesh()->GetBoneIndex(FName(Bone))!=INDEX_NONE){Start=GetMesh()->GetSocketLocation(FName(Bone));break;}
        }
        FVector End=bGrip?GripAnchor+Side*Sign*23.f:bCharge?Start+Forward*(35.f+Charge*115.f)+Side*Sign*30.f:Start+StretchDirection*FMath::Lerp(95.f,8.f,FMath::Clamp((Now-StretchReleasedAt)/.26f,0.f,1.f));
        for(int32 I=0;I<3;++I)
        {
            auto* Strand=ElasticArmStrands[Arm*3+I].Get();if(!Strand)continue;
            const FVector Shift=Side*(I-1)*2.2f;
            const FVector Delta=End-Start;
            const float Length=Delta.Size();
            Strand->SetVisibility(Length>3.f);
            Strand->SetWorldLocationAndRotation((Start+End)*.5f+Shift,FRotationMatrix::MakeFromZ(Delta.GetSafeNormal()).Rotator());
            Strand->SetWorldScale3D(FVector(.038f,.038f,FMath::Max(Length/100.f,.01f)));
        }
    }
}
void ABlackwaterCharacter::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis("MoveForward", this, &ABlackwaterCharacter::MoveForward);
    Input->BindAxis("MoveRight", this, &ABlackwaterCharacter::MoveRight);
    Input->BindAxis("Turn", this, &APawn::AddControllerYawInput);
    Input->BindAxis("LookUp", this, &APawn::AddControllerPitchInput);
    Input->BindAxis("Zoom", this, &ABlackwaterCharacter::Zoom);
    Input->BindAction("Jump", IE_Pressed, this, &ABlackwaterCharacter::JumpOrMantle);
    Input->BindAction("Grapple", IE_Pressed, this, &ABlackwaterCharacter::ToggleGrapple);
    Input->BindAction("ClickGrapple", IE_Pressed, this, &ABlackwaterCharacter::ClickGrapple);
    Input->BindAction("ElasticLash", IE_Pressed, this, &ABlackwaterCharacter::ElasticLash);
    Input->BindAction("Jump", IE_Released, this, &ACharacter::StopJumping);
    Input->BindAction("Run", IE_Pressed, this, &ABlackwaterCharacter::StartRun);
    Input->BindAction("Run", IE_Released, this, &ABlackwaterCharacter::StopRun);
    Input->BindAction("Stretch", IE_Pressed, this, &ABlackwaterCharacter::StartStretch);
    Input->BindAction("Stretch", IE_Released, this, &ABlackwaterCharacter::ReleaseStretch);
    Input->BindAction("Interact", IE_Pressed, this, &ABlackwaterCharacter::Interact);
    Input->BindAction("UrbanFloorUp", IE_Pressed, this, &ABlackwaterCharacter::UrbanFloorUp);
    Input->BindAction("UrbanFloorDown", IE_Pressed, this, &ABlackwaterCharacter::UrbanFloorDown);
    Input->BindAction("CraftHammer", IE_Pressed, this, &ABlackwaterCharacter::CraftHammer);
    Input->BindAction("CraftAxe", IE_Pressed, this, &ABlackwaterCharacter::CraftAxe);
    Input->BindAction("CraftPickaxe", IE_Pressed, this, &ABlackwaterCharacter::CraftPickaxe);
    Input->BindAction("CraftShovel", IE_Pressed, this, &ABlackwaterCharacter::CraftShovel);
    Input->BindAction("SavePreview", IE_Pressed, this, &ABlackwaterCharacter::SavePreview);
    Input->BindAction("LoadPreview", IE_Pressed, this, &ABlackwaterCharacter::LoadPreview);
    Input->BindAction("CycleBuild", IE_Pressed, this, &ABlackwaterCharacter::CycleBuild);
    Input->BindAction("RotateBuild", IE_Pressed, this, &ABlackwaterCharacter::RotateBuild);
    Input->BindAction("PlaceBuild", IE_Pressed, this, &ABlackwaterCharacter::PlaceBuild);
    Input->BindAction("DepositSupplies", IE_Pressed, this, &ABlackwaterCharacter::DepositSupplies);
    Input->BindAction("WithdrawSupplies", IE_Pressed, this, &ABlackwaterCharacter::WithdrawSupplies);
    Input->BindAction("DismantleBuild", IE_Pressed, this, &ABlackwaterCharacter::DismantleBuild);
    Input->BindAction("CycleIndustry", IE_Pressed, this, &ABlackwaterCharacter::CycleIndustry);
    Input->BindAction("CraftIndustry", IE_Pressed, this, &ABlackwaterCharacter::CraftSelectedIndustry);
}
void ABlackwaterCharacter::MoveForward(float Value)
{
    if(IsDefeated())return;
    if(IsGripping())return;
    if (Controller && !FMath::IsNearlyZero(Value))
        AddMovementInput(FRotationMatrix(FRotator(0.f, Controller->GetControlRotation().Yaw, 0.f)).GetUnitAxis(EAxis::X), Value);
}
void ABlackwaterCharacter::MoveRight(float Value)
{
    if(IsDefeated())return;
    if(IsGripping())return;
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
    if(IsDefeated())return;
    if(!IsGripping()&&GetWorld()&&(GetCharacterMovement()->IsMovingOnGround()||FMath::Abs(GetVelocity().Z)<40.f))
    {
        StretchStarted=GetWorld()->GetTimeSeconds();
        NotifySurvival(TEXT("Charging elastic bounce - release RMB"));
    }
}
void ABlackwaterCharacter::ReleaseStretch()
{
    if(StretchStarted<0.f || !GetWorld()) return;
    const float Charge=FMath::Clamp((GetWorld()->GetTimeSeconds()-StretchStarted)/1.25f,0.f,1.f);
    StretchStarted=-1.f;
    if(!GetCharacterMovement()->IsMovingOnGround()&&FMath::Abs(GetVelocity().Z)>=40.f) return;
    const FRotator View=Controller?Controller->GetControlRotation():GetActorRotation();
    const FVector Forward=FRotationMatrix(FRotator(0.f,View.Yaw,0.f)).GetUnitAxis(EAxis::X);
    StretchDirection=Forward;
    StretchReleasedAt=GetWorld()->GetTimeSeconds();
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
    const FString Lift=UrbanLiftPrompt();
    if(!Lift.IsEmpty())return Lift;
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
    if(IsDefeated())return;
    if(IsGripping())return;
    ABWPreviewInteractable* Item=FindInteraction();
    if(!Item){NotifySurvival(TEXT("Move closer to an interaction marker"));return;}
    if(Item->Kind==EBWPreviewKind::Resource)
    {
        CollectPreviewResource(Item);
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
    if(IsDefeated())return;
    if(IsGripping())return;
    if(StarterTools.Contains(Id)){NotifySurvival(TEXT("Tool already crafted"));return;}
    const FBWStarterRecipe* Recipe=nullptr;
    for(const auto& Row:BWStarterRecipes)if(FName(Row.Id)==Id){Recipe=&Row;break;}
    if(!Recipe)return;
    const FName Wood(TEXT("wood")),Stone(TEXT("stone"));
    BWEconomy::FStock Cost;Cost.Add(Wood,Recipe->Wood);Cost.Add(Stone,Recipe->Stone);
    if(!BWEconomy::Pay(Resources,BaseStock,Cost,IsAtBase()))
    {NotifySurvival(FString::Printf(TEXT("%s requires %d wood and %d stone"),Recipe->Label,Recipe->Wood,Recipe->Stone));return;}
    StarterTools.Add(Id);
    bHammer=StarterTools.Contains(FName(TEXT("hammer")));
    NotifySurvival(FString::Printf(TEXT("Crafted %s"),Recipe->Label));
}

ABWPreviewInteractable* ABlackwaterCharacter::FindBaseMarker(const FString& Name) const
{
    if(Name.IsEmpty()||!GetWorld())return nullptr;
    for(TActorIterator<ABWPreviewInteractable> It(GetWorld());It;++It)
        if(IsValid(*It)&&It->Kind==EBWPreviewKind::Claim&&It->Label==Name)return *It;
    return nullptr;
}
int32 ABlackwaterCharacter::StoredResourceCount(FName Key) const {return BaseStock.FindRef(Key);}
bool ABlackwaterCharacter::IsAtBase() const
{
    const auto* Base=FindBaseMarker(ClaimedBase);
    return Base&&FVector::Dist2D(GetActorLocation(),Base->GetActorLocation())<1200.f&&
        FMath::Abs(GetActorLocation().Z-Base->GetActorLocation().Z)<400.f;
}
void ABlackwaterCharacter::DepositSupplies()
{
    if(IsDefeated())return;
    if(!IsAtBase()){NotifySurvival(TEXT("Return to your base"));return;}
    BWEconomy::Transfer(Resources,BaseStock);
    NotifySurvival(TEXT("Supplies stored"));
}
void ABlackwaterCharacter::WithdrawSupplies()
{
    if(IsDefeated())return;
    if(!IsAtBase()){NotifySurvival(TEXT("Return to your base"));return;}
    BWEconomy::Transfer(BaseStock,Resources);
    NotifySurvival(TEXT("Supplies withdrawn"));
}
void ABlackwaterCharacter::DismantleBuild()
{
    if(IsDefeated())return;
    if(IsGripping())return;
    if(!bHammer||!GetWorld()||!FollowCamera){NotifySurvival(TEXT("Craft a hammer first"));return;}
    FHitResult Hit;
    FCollisionQueryParams Query;Query.AddIgnoredActor(this);
    const FVector Start=FollowCamera->GetComponentLocation();
    if(!GetWorld()->LineTraceSingleByChannel(Hit,Start,Start+FollowCamera->GetForwardVector()*4000.f,ECC_Visibility,Query))
    {NotifySurvival(TEXT("Aim at your own construction"));return;}
    auto* Piece=Cast<ABWBuildPiece>(Hit.GetActor());
    if(!IsValid(Piece)||!BuiltPieces.Contains(Piece)||FVector::Dist(GetActorLocation(),Hit.ImpactPoint)>250.f)
    {NotifySurvival(TEXT("Move closer to your own construction"));return;}
    const FName Kind=Piece->Record.Kind;
    if(!BWBuildDefinition(Kind)||DismantledCounts.FindRef(Kind)>=10000)
    {NotifySurvival(TEXT("Cannot reclaim this piece"));return;}
    if(!Piece->Destroy())return;
    BuiltPieces.Remove(Piece);
    ++DismantledCounts.FindOrAdd(Kind);
    // Original surface furniture reclaim returns exactly one wood.
    ++Resources.FindOrAdd(FName(TEXT("wood")));
    NotifySurvival(TEXT("Reclaimed construction: +1 wood"));
}
FString ABlackwaterCharacter::BuildSelection() const
{
    const auto& D=BWBuildDefinitions[BuildIndex];
    return FString::Printf(TEXT("%s | W%d S%d M%d | %d degrees"),D.Label,D.Wood,D.Stone,D.Metal,BuildTurn*90);
}
void ABlackwaterCharacter::CycleBuild()
{
    BuildIndex=(BuildIndex+1)%UE_ARRAY_COUNT(BWBuildDefinitions);
    NotifySurvival(BuildSelection());
}
void ABlackwaterCharacter::RotateBuild()
{
    BuildTurn=(BuildTurn+1)%4;
    NotifySurvival(BuildSelection());
}
void ABlackwaterCharacter::PlaceBuild()
{
    if(IsDefeated())return;
    auto* Base=FindBaseMarker(ClaimedBase);
    if(!Base||!bHammer){NotifySurvival(TEXT("Claim a base and craft a hammer first"));return;}
    if(!GetCharacterMovement()->IsMovingOnGround()||BuiltPieces.Num()>=100)
    {NotifySurvival(TEXT("Land first; maximum 100 preview pieces"));return;}
    const FVector Anchor=Base->GetActorLocation();
    const auto& D=BWBuildDefinitions[BuildIndex];
    if(FName(D.Id)==FName(TEXT("furnace"))&&!HasStationNearby(FName(TEXT("workbench"))))
    {NotifySurvival(TEXT("Build a workbench nearby first"));return;}
    const FName Wood(TEXT("wood")),Stone(TEXT("stone")),Metal(TEXT("metal"));
    BWEconomy::FStock Cost;Cost.Add(Wood,D.Wood);Cost.Add(Stone,D.Stone);Cost.Add(Metal,D.Metal);
    if(!BWEconomy::CanPay(Resources,BaseStock,Cost,IsAtBase()))
    {NotifySurvival(TEXT("Not enough materials"));return;}
    const float Yaw=Controller?Controller->GetControlRotation().Yaw:GetActorRotation().Yaw;
    FVector Target=GetActorLocation()+FRotator(0,Yaw,0).Vector()*300.f;
    Target.X=Anchor.X+FMath::GridSnap(Target.X-Anchor.X,50.0);
    Target.Y=Anchor.Y+FMath::GridSnap(Target.Y-Anchor.Y,50.0);
    if(FVector::Dist2D(Target,Anchor)>1500.f||FMath::Abs(Target.Z-Anchor.Z)>400.f)
    {NotifySurvival(TEXT("Build within 15 m of your base at surface level"));return;}
    FHitResult Ground;
    FCollisionQueryParams Query;
    Query.AddIgnoredActor(this);
    if(!GetWorld()->LineTraceSingleByChannel(Ground,Target,Target-FVector(0,0,250.f),ECC_Visibility,Query)||
       Ground.ImpactNormal.Z<.9f||Cast<ABWBuildPiece>(Ground.GetActor()))
    {NotifySurvival(TEXT("Choose a clear, flat ground position"));return;}
    FBWPlacedPiece Record;
    Record.Kind=FName(D.Id);Record.Ground=Ground.ImpactPoint+FVector(0,0,2.f);Record.QuarterTurn=BuildTurn;
    if(!ABWBuildPiece::IsClear(GetWorld(),Record))
    {NotifySurvival(TEXT("Placement blocked"));return;}
    auto* Piece=GetWorld()->SpawnActor<ABWBuildPiece>(Record.Ground,FRotator::ZeroRotator);
    if(!Piece||!Piece->Configure(Record))
    {if(Piece)Piece->Destroy();NotifySurvival(TEXT("Could not create piece"));return;}
    if(!BWEconomy::Pay(Resources,BaseStock,Cost,IsAtBase()))
    {Piece->Destroy();NotifySurvival(TEXT("Not enough materials"));return;}
    BuiltPieces.Add(Piece);
    NotifySurvival(FString::Printf(TEXT("Built %s"),D.Label));
}

// Native local preview slot. Never touches browser storage.
namespace
{
    const FString BWPreviewSlot(TEXT("Blackwater_Unreal_Preview_v6"));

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
    Save->Integrity=Integrity;
    Save->Resources=Resources;
    Save->BaseStock=BaseStock;
    Save->DismantledCounts=DismantledCounts;
    Save->IndustryCounts=IndustryCounts;
    Save->ClaimedBase=ClaimedBase;
    Save->bHammer=bHammer;
    Save->StarterTools=StarterTools.Array();
    for(const auto& Piece:BuiltPieces)if(IsValid(Piece))Save->BuiltPieces.Add(Piece->Record);
    Save->bVisitedInterior=bVisitedInterior;
    Save->Position=GetActorLocation();
    Save->Rotation=GetActorRotation();
    for(const auto& Pair:Pickups)if(Pair.Value->bConsumed)Save->ConsumedPickups.Add(Pair.Key);
    const bool bSaved=UGameplayStatics::SaveGameToSlot(Save,PreviewTestSlot.IsEmpty()?BWPreviewSlot:PreviewTestSlot,0);
    NotifySurvival(bSaved?TEXT("Blackwater progress saved"):TEXT("Save failed; progress remains in this session"));
}
void ABlackwaterCharacter::LoadPreview()
{
    if(IsGripping()){NotifySurvival(TEXT("Release the ledge before loading"));return;}
    TMap<FName,ABWPreviewInteractable*> Pickups;
    if(!GatherPreviewPickups(GetWorld(),Pickups))
    {NotifySurvival(TEXT("Preview load unavailable: world markers not ready"));return;}
    FString Slot=PreviewTestSlot.IsEmpty()?BWPreviewSlot:PreviewTestSlot;
    int32 Version=6;
    if(PreviewTestSlot.IsEmpty())
    {
        for(;Version>=3;--Version)
        {
            Slot=FString::Printf(TEXT("Blackwater_Unreal_Preview_v%d"),Version);
            if(UGameplayStatics::DoesSaveGameExist(Slot,0))break;
        }
    }
    if(Version<3||!UGameplayStatics::DoesSaveGameExist(Slot,0))
    {NotifySurvival(TEXT("No preview save yet"));return;}
    const UBWPreviewSave* Save=Cast<UBWPreviewSave>(UGameplayStatics::LoadGameFromSlot(Slot,0));
    if(!Save||Save->SchemaVersion!=Version||!FMath::IsFinite(Save->Integrity)||Save->Integrity<=0.f||Save->Integrity>100.f||Save->MapName!=UGameplayStatics::GetCurrentLevelName(this,true)||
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
    // Reconstruct lifetime costs and reclaim credits; check the final aggregate balance.
    const FName Metal(TEXT("metal"));
    if((!Save->DismantledCounts.IsEmpty()||!Save->BaseStock.IsEmpty())&&Save->ClaimedBase.IsEmpty())
    {NotifySurvival(TEXT("Stock or reclaim history without a base"));return;}
    if(!Save->DismantledCounts.IsEmpty()&&!Save->bHammer)
    {NotifySurvival(TEXT("Reclaim history without hammer"));return;}
    for(const auto& Pair:Save->DismantledCounts)
    {
        const auto* D=BWBuildDefinition(Pair.Key);
        if(!D||Pair.Value<=0||Pair.Value>10000)
        {NotifySurvival(TEXT("Invalid reclaim history"));return;}
        ExpectedResources.FindOrAdd(FName(TEXT("wood")))+=(1-D->Wood)*Pair.Value;
        ExpectedResources.FindOrAdd(FName(TEXT("stone")))-=D->Stone*Pair.Value;
        ExpectedResources.FindOrAdd(Metal)-=D->Metal*Pair.Value;
    }
    if(!Save->IndustryCounts.IsEmpty()&&(Save->ClaimedBase.IsEmpty()||!Save->bHammer))
    {NotifySurvival(TEXT("Industry history without base or hammer"));return;}
    if(!BWIndustryBalance(ExpectedResources,Save->IndustryCounts))
    {NotifySurvival(TEXT("Invalid industry history"));return;}
    // Validate the entire provisional economy before changing either player or world state.
    TSet<FName> RestoredTools;
    const FName Wood(TEXT("wood")),Stone(TEXT("stone"));
    for(const FName Id:Save->StarterTools)
    {
        const FBWStarterRecipe* Recipe=nullptr;
        for(const auto& Row:BWStarterRecipes)if(FName(Row.Id)==Id){Recipe=&Row;break;}
        if(!Recipe||RestoredTools.Contains(Id))
        {NotifySurvival(TEXT("Invalid saved crafting progress"));return;}
        ExpectedResources.FindOrAdd(Wood)-=Recipe->Wood;
        ExpectedResources.FindOrAdd(Stone)-=Recipe->Stone;
        RestoredTools.Add(Id);
    }
    if(Save->bHammer!=RestoredTools.Contains(FName(TEXT("hammer"))))
    {NotifySurvival(TEXT("Inconsistent saved tool state"));return;}
    const auto* SavedBase=FindBaseMarker(Save->ClaimedBase);
    if(Save->BuiltPieces.Num()>100||(!Save->BuiltPieces.IsEmpty()&&(!SavedBase||!Save->bHammer)))
    {NotifySurvival(TEXT("Invalid saved construction"));return;}
    for(const auto& Record:Save->BuiltPieces)
    {
        const auto* D=BWBuildDefinition(Record.Kind);
        if(!D||Record.Ground.ContainsNaN()||Record.QuarterTurn<0||Record.QuarterTurn>3||
           FVector::Dist2D(Record.Ground,SavedBase->GetActorLocation())>1500.f||
           FMath::Abs(Record.Ground.Z-SavedBase->GetActorLocation().Z)>400.f)
        {NotifySurvival(TEXT("Invalid saved build record"));return;}
        if(D->Wood)ExpectedResources.FindOrAdd(Wood)-=D->Wood;
        if(D->Stone)ExpectedResources.FindOrAdd(Stone)-=D->Stone;
        if(D->Metal)ExpectedResources.FindOrAdd(Metal)-=D->Metal;
    }
    for(const auto& Pair:Save->Resources)
        if(Pair.Value<0||(!ExpectedResources.Contains(Pair.Key)&&Pair.Value!=0))
        {NotifySurvival(TEXT("Invalid saved bag"));return;}
    for(const auto& Pair:Save->BaseStock)
        if(Pair.Value<0||Pair.Key==FName(TEXT("bands"))||(!ExpectedResources.Contains(Pair.Key)&&Pair.Value!=0))
        {NotifySurvival(TEXT("Invalid saved base stock"));return;}
    for(const auto& Pair:ExpectedResources)
        if(Pair.Value<0||int64(Save->Resources.FindRef(Pair.Key))+int64(Save->BaseStock.FindRef(Pair.Key))!=Pair.Value)
        {NotifySurvival(TEXT("Incomplete saved inventory"));return;}
    if(!Save->ClaimedBase.IsEmpty())
    {
        bool bKnown=false;
        for(TActorIterator<ABWPreviewInteractable> It(GetWorld());It;++It)
            if(IsValid(*It)&&It->Kind==EBWPreviewKind::Claim&&It->Label==Save->ClaimedBase){bKnown=true;break;}
        if(!bKnown){NotifySurvival(TEXT("Saved base no longer exists"));return;}
    }
    // Stage replacement pieces with old collision disabled, and roll back on any failure.
    TArray<TObjectPtr<ABWBuildPiece>> Staged;
    for(const auto& Piece:BuiltPieces)if(IsValid(Piece))Piece->SetActorEnableCollision(false);
    auto Rollback=[&]()
    {
        for(const auto& Piece:Staged)if(IsValid(Piece)){Piece->SetActorEnableCollision(false);Piece->Destroy();}
        for(const auto& Piece:BuiltPieces)if(IsValid(Piece))Piece->SetActorEnableCollision(true);
    };
    for(const auto& Record:Save->BuiltPieces)
    {
        if(!ABWBuildPiece::IsClear(GetWorld(),Record,this))
        {Rollback();NotifySurvival(TEXT("Saved construction blocked; current progress unchanged"));return;}
        auto* Piece=GetWorld()->SpawnActor<ABWBuildPiece>(Record.Ground,FRotator::ZeroRotator);
        if(Piece)Staged.Add(Piece);
        if(!Piece||!Piece->Configure(Record))
        {Rollback();NotifySurvival(TEXT("Could not restore construction"));return;}
    }
    FCollisionQueryParams Query;
    Query.AddIgnoredActor(this);
    if(GetWorld()->OverlapBlockingTestByChannel(Save->Position+FVector(0,0,2.f),FQuat::Identity,ECC_Pawn,
       FCollisionShape::MakeCapsule(GetCapsuleComponent()->GetScaledCapsuleRadius(),GetCapsuleComponent()->GetScaledCapsuleHalfHeight()),Query))
    {Rollback();NotifySurvival(TEXT("Saved position blocked; current progress unchanged"));return;}
    if(!TeleportTo(Save->Position+FVector(0,0,2.f),Save->Rotation,false,false))
    {Rollback();NotifySurvival(TEXT("Could not restore saved position"));return;}
    for(const auto& Piece:BuiltPieces)if(IsValid(Piece))Piece->Destroy();
    BuiltPieces=MoveTemp(Staged);
    GetCharacterMovement()->StopMovementImmediately();
    StretchStarted=-1.f;
    Integrity=Save->Integrity;
    GetCharacterMovement()->SetMovementMode(MOVE_Falling);
    Resources=Save->Resources;
    BaseStock=Save->BaseStock;
    DismantledCounts=Save->DismantledCounts;
    IndustryCounts=Save->IndustryCounts;
    ClaimedBase=Save->ClaimedBase;
    StarterTools=MoveTemp(RestoredTools);
    bHammer=Save->bHammer;
    bVisitedInterior=Save->bVisitedInterior;
    CollectedPiles=Consumed.Num();
    for(const auto& Pair:Pickups)Pair.Value->SetConsumed(Consumed.Contains(Pair.Key));
    NotifySurvival(TEXT("Blackwater progress restored"));
}
