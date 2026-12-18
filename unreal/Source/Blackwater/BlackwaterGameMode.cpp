#include "BlackwaterGameMode.h"
#include "BlackwaterCharacter.h"
#include "AshwickPreview.h"
#include "BlackwaterPreviewGameplay.h"
#include "Components/CapsuleComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Engine/World.h"
#include "Kismet/GameplayStatics.h"
ABlackwaterGameMode::ABlackwaterGameMode()
{
    DefaultPawnClass = ABlackwaterCharacter::StaticClass();
    HUDClass = ABWPreviewHUD::StaticClass();
}

void ABlackwaterGameMode::StartPlay()
{
    Super::StartPlay();
    // Preview is opt-in via the existing untitled test map, never injected into an authored map.
    if(!GetWorld())return;
    const FString Map=GetWorld()->GetMapName();
    const bool bImportedSurface=Map.Contains(TEXT("NativeLooks_world"));
    if(!bImportedSurface&&!Map.Contains(TEXT("Untitled")))return;
    APlayerController* PC=GetWorld()->GetFirstPlayerController();
    if(PC)
    {
        PC->SetInputMode(FInputModeGameOnly());
        PC->bShowMouseCursor=false;
        PC->ResetIgnoreMoveInput();
        PC->ResetIgnoreLookInput();
        PC->SetPause(false);
        if(!PC->GetPawn())RestartPlayer(PC);
    }
    ABlackwaterCharacter* Character=PC?Cast<ABlackwaterCharacter>(PC->GetPawn()):nullptr;
    if(bImportedSurface)
    {
        BlackwaterSpawnAshwickPreview(GetWorld(),FVector::ZeroVector,true);
        if(Character)
        {
            const auto* Capsule=Character->GetCapsuleComponent();
            const float Half=Capsule->GetScaledCapsuleHalfHeight();
            const auto Shape=FCollisionShape::MakeCapsule(Capsule->GetScaledCapsuleRadius(),Half);
            FCollisionQueryParams Query; Query.AddIgnoredActor(Character);
            // Find an actual clear spot on the starter road; never force a pawn inside hidden R3 collision.
            for(const FVector2D& Offset : TArray<FVector2D>{{0,0},{0,100},{0,-100},{200,0},{-200,0},{400,0},{-400,0}})
            {
                FHitResult Ground;
                const FVector XY(Offset.X,Offset.Y,0.f);
                if(!GetWorld()->LineTraceSingleByChannel(Ground,XY+FVector(0,0,400),XY-FVector(0,0,100),ECC_Visibility,Query)||Ground.ImpactNormal.Z<.7f||Ground.ImpactPoint.Z>80.f)continue;
                const FVector Stand=Ground.ImpactPoint+FVector(0,0,Half+4.f);
                if(GetWorld()->OverlapBlockingTestByChannel(Stand,FQuat::Identity,ECC_Pawn,Shape,Query))continue;
                Character->SetActorLocation(Stand,false,nullptr,ETeleportType::TeleportPhysics);
                break;
            }
            Character->GetCharacterMovement()->StopMovementImmediately();
            Character->GetCharacterMovement()->SetMovementMode(MOVE_Walking);
        }
        return;
    }
    if (!Character) return;
    const FVector Start=Character->GetActorLocation();
    const float Half=Character->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
    // Raise the test district slightly above the current flat preview landscape.
    const FVector Origin(Start.X,Start.Y,Start.Z-Half+35.f);
    BlackwaterSpawnAshwickPreview(GetWorld(),Origin);
    Character->SetActorLocation(Origin+FVector(0.f,0.f,Half+20.f),false,nullptr,ETeleportType::TeleportPhysics);
    Character->GetCharacterMovement()->StopMovementImmediately();
}
