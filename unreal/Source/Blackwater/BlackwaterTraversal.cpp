#include "BlackwaterCharacter.h"
#include "Components/CapsuleComponent.h"
#include "Components/PrimitiveComponent.h"
#include "Engine/World.h"
#include "Camera/CameraComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/CharacterMovementComponent.h"

// Native collision-based preview of source.html grapple / holdGrip / mantle.
// Geometry, not building names, defines the ledge. All coordinates are UE cm.
bool ABlackwaterCharacter::IsGripping() const {return GripPhase!=EGripPhase::None;}

void ABlackwaterCharacter::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    if(IsGripping())TickGrip(DeltaSeconds);
    TickSurvival(DeltaSeconds);
    TickHDVisual();
    TickElasticArms();
}

bool ABlackwaterCharacter::GripPathClear(const FVector& From,const FVector& To) const
{
    if(!GetWorld())return false;
    FCollisionQueryParams Query;Query.AddIgnoredActor(this);
    const auto* Capsule=GetCapsuleComponent();
    const auto Shape=FCollisionShape::MakeCapsule(Capsule->GetScaledCapsuleRadius(),Capsule->GetScaledCapsuleHalfHeight());
    return !GetWorld()->SweepTestByChannel(From,To,FQuat::Identity,ECC_Pawn,Shape,Query);
}

bool ABlackwaterCharacter::FindGripTarget(bool bCameraAim)
{
    if(!GetWorld())return false;
    const auto* Capsule=GetCapsuleComponent();
    const float Half=Capsule->GetScaledCapsuleHalfHeight(),Radius=Capsule->GetScaledCapsuleRadius();
    const FVector Start=GetActorLocation();
    const float Yaw=Controller?Controller->GetControlRotation().Yaw:GetActorRotation().Yaw;
    const FVector Forward=FRotator(0,Yaw,0).Vector();
    // Provisional reach until browser form/health progression is ported.
    const float Reach=ElasticReach();
    FCollisionQueryParams Query;Query.AddIgnoredActor(this);Query.bTraceComplex=true;
    FHitResult Wall;
    bool bWall=false;
    float ClickedRoofZ=0.f;
    bool bClickedRoof=false;
    if(bCameraAim)
    {
        if(!FollowCamera)return false;
        FVector RayStart=FollowCamera->GetComponentLocation();
        FVector RayDir=FollowCamera->GetForwardVector();
        if(auto* PC=Cast<APlayerController>(Controller))
        {
            // Captured third-person camera uses the HUD crosshair. If the
            // game exposes a mouse cursor, use its actual screen position.
            if(PC->bShowMouseCursor)
            {
                FVector Origin,Direction;
                if(PC->DeprojectMousePositionToWorld(Origin,Direction))
                {RayStart=Origin;RayDir=Direction;}
            }
        }
        FHitResult Aim;
        const float TraceLength=FVector::Dist(RayStart,Start)+Reach+100.f;
        if(!GetWorld()->LineTraceSingleByChannel(Aim,RayStart,RayStart+RayDir*TraceLength,ECC_Visibility,Query))return false;
        const FVector Feet=Start-FVector(0,0,Half);
        if(FVector::Dist(Feet,Aim.ImpactPoint)>Reach+Radius+35.f)return false;
        if(FMath::Abs(Aim.ImpactNormal.Z)<.35f)
        {Wall=Aim;bWall=true;}
        else if(Aim.ImpactNormal.Z>.75f)
        {
            // A click on the top of a ledge resolves the nearby vertical
            // face toward the player rather than using a chest-height ray.
            FVector Toward=Start-Aim.ImpactPoint;Toward.Z=0.f;
            Toward=Toward.GetSafeNormal();
            if(Toward.IsNearlyZero())return false;
            for(float Down:{15.f,40.f,80.f})
            {
                const FVector Top=Aim.ImpactPoint-FVector(0,0,Down);
                if(GetWorld()->LineTraceSingleByChannel(Wall,Top+Toward*220.f,Top-Toward*45.f,ECC_Visibility,Query)&&
                   FMath::Abs(Wall.ImpactNormal.Z)<.35f)
                {bWall=true;bClickedRoof=true;ClickedRoofZ=Aim.ImpactPoint.Z;break;}
            }
        }
        if(!bWall)return false;
    }
    else
    {
        for(float Offset:{0.f,100.f,-40.f})
        {
            const FVector Eye=Start+FVector(0,0,Offset);
            if(GetWorld()->LineTraceSingleByChannel(Wall,Eye,Eye+Forward*Reach,ECC_Visibility,Query)&&
               FMath::Abs(Wall.ImpactNormal.Z)<.3f)
            {bWall=true;break;}
        }
    }
    if(!bWall||!Wall.GetComponent())return false;
    const FVector Outward=FVector(Wall.ImpactNormal.X,Wall.ImpactNormal.Y,0).GetSafeNormal();
    FVector Approach=bCameraAim?Wall.ImpactPoint-Start:Forward;Approach.Z=0.f;Approach=Approach.GetSafeNormal();
    if(Outward.IsNearlyZero()||FVector::DotProduct(Outward,Approach)>-.2f)return false;
    const FVector Inward=-Outward;
    // Probe just inside the ledge, downward from the maximum reachable height.
    FVector Probe=Wall.ImpactPoint+Inward*(Radius+35.f);
    Probe.Z=bClickedRoof?ClickedRoofZ+20.f:Start.Z-Half+Reach+5.f;
    FHitResult Roof;
    if(!GetWorld()->LineTraceSingleByChannel(Roof,Probe,Probe-FVector(0,0,Reach+Half),ECC_Visibility,Query)||
       Roof.ImpactNormal.Z<.85f||!Roof.GetComponent())return false;
    const float Top=Roof.ImpactPoint.Z;
    if(bClickedRoof&&FMath::Abs(Top-ClickedRoofZ)>35.f)return false;
    const FVector Edge(Wall.ImpactPoint.X,Wall.ImpactPoint.Y,Top);
    const FVector Feet=Start-FVector(0,0,Half);
    if(Top-Feet.Z<45.f||FVector::Dist(Feet,Edge)>Reach)return false;
    FVector Hang=Edge+Outward*(Radius+18.f);
    Hang.Z=FMath::Max(Feet.Z+Half+4.f,Top-145.f);
    FVector Stand=Roof.ImpactPoint+FVector(0,0,Half+5.f);
    FVector Rise(Hang.X,Hang.Y,Stand.Z);
    if(!GripPathClear(Start,Hang)||!GripPathClear(Hang,Rise)||!GripPathClear(Rise,Stand))return false;
    // Confirm the standing capsule has actual support beneath it.
    FHitResult Support;
    if(!GetWorld()->LineTraceSingleByChannel(Support,Stand,Stand-FVector(0,0,Half+15.f),ECC_Visibility,Query)||
       Support.ImpactNormal.Z<.85f||FMath::Abs(Support.ImpactPoint.Z-Top)>5.f)return false;
    GripAnchor=Edge;GripHang=Hang;GripRise=Rise;GripStand=Stand;GripSurface=Roof.GetComponent();
    return true;
}

void ABlackwaterCharacter::ToggleGrapple(){BeginGrapple(false);}
void ABlackwaterCharacter::ClickGrapple(){BeginGrapple(true);}
void ABlackwaterCharacter::BeginGrapple(bool bCameraAim)
{
    if(IsDefeated())return;
    if(IsGripping()){ReleaseGrip();NotifySurvival(TEXT("Released ledge"));return;}
    if(StretchStarted>=0.f)StretchStarted=-1.f;
    if(!FindGripTarget(bCameraAim)){NotifySurvival(TEXT("Aim at a reachable, clear ledge"));return;}
    auto* Movement=GetCharacterMovement();
    StopJumping();ConsumeMovementInputVector();Movement->StopMovementImmediately();
    // Disable physics movement while traversing with explicit capsule sweeps.
    Movement->DisableMovement();
    GripPhase=EGripPhase::Pull;bMantleQueued=false;
    NotifySurvival(TEXT("Grabbing ledge - Space climbs, LMB/F releases"));
}

void ABlackwaterCharacter::JumpOrMantle()
{
    if(IsDefeated())return;
    if(!IsGripping()){Jump();return;}
    if(GripPhase==EGripPhase::Pull){bMantleQueued=true;return;}
    if(GripPhase==EGripPhase::Hold)
    {
        if(!GripPathClear(GetActorLocation(),GripRise)||!GripPathClear(GripRise,GripStand))
        {NotifySurvival(TEXT("Climb blocked"));return;}
        GripPhase=EGripPhase::Rise;
    }
}

void ABlackwaterCharacter::ReleaseGrip()
{
    GripPhase=EGripPhase::None;bMantleQueued=false;GripSurface.Reset();
    auto* Movement=GetCharacterMovement();
    Movement->StopMovementImmediately();Movement->SetMovementMode(MOVE_Falling);
}

void ABlackwaterCharacter::TickGrip(float DeltaSeconds)
{
    if(!GripSurface.IsValid()||!GripSurface->IsRegistered())
    {ReleaseGrip();return;}
    if(GripPhase==EGripPhase::Hold)return;
    const bool bPull=GripPhase==EGripPhase::Pull;
    const FVector Target=bPull?GripHang:GripPhase==EGripPhase::Rise?GripRise:GripStand;
    const FVector Start=GetActorLocation();
    const FVector Next=FMath::VInterpConstantTo(Start,Target,FMath::Clamp(DeltaSeconds,0.f,.05f),bPull?1300.f:750.f);
    FHitResult Hit;
    SetActorLocation(Next,true,&Hit,ETeleportType::None);
    if(Hit.bBlockingHit){ReleaseGrip();NotifySurvival(TEXT("Traversal blocked"));return;}
    if(!GetActorLocation().Equals(Target,1.f))return;
    if(bPull)
    {
        GripPhase=EGripPhase::Hold;
        NotifySurvival(TEXT("Holding - Space climbs, LMB/F releases"));
        if(bMantleQueued)JumpOrMantle();
    }
    else if(GripPhase==EGripPhase::Rise)GripPhase=EGripPhase::Cross;
    else {ReleaseGrip();NotifySurvival(TEXT("Climbed ledge"));}
}
