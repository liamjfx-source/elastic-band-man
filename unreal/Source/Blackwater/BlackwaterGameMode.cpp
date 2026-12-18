#include "BlackwaterGameMode.h"
#include "BlackwaterCharacter.h"
#include "AshwickPreview.h"
#include "BlackwaterPreviewGameplay.h"
#include "Components/CapsuleComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Engine/World.h"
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
    if(bImportedSurface)
    {
        BlackwaterSpawnAshwickPreview(GetWorld(),FVector::ZeroVector,true);
        return;
    }
    APlayerController* PC=GetWorld()->GetFirstPlayerController();
    ABlackwaterCharacter* Character=PC?Cast<ABlackwaterCharacter>(PC->GetPawn()):nullptr;
    if (!Character) return;
    const FVector Start=Character->GetActorLocation();
    const float Half=Character->GetCapsuleComponent()->GetScaledCapsuleHalfHeight();
    // Raise the test district slightly above the current flat preview landscape.
    const FVector Origin(Start.X,Start.Y,Start.Z-Half+35.f);
    BlackwaterSpawnAshwickPreview(GetWorld(),Origin);
    Character->SetActorLocation(Origin+FVector(0.f,0.f,Half+20.f),false,nullptr,ETeleportType::TeleportPhysics);
    Character->GetCharacterMovement()->StopMovementImmediately();
}
