#pragma once
#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "BlackwaterBuildPiece.h"
#include "BlackwaterPreviewSave.generated.h"

// Deliberately separate from any browser save or future production save schema.
UCLASS()
class BLACKWATER_API UBWPreviewSave : public USaveGame
{
    GENERATED_BODY()
public:
    UPROPERTY(SaveGame) int32 SchemaVersion=6;
    UPROPERTY(SaveGame) FString MapName;
    UPROPERTY(SaveGame) float Integrity=100.f;
    UPROPERTY(SaveGame) TMap<FName,int32> Resources;
    UPROPERTY(SaveGame) TMap<FName,int32> BaseStock;
    UPROPERTY(SaveGame) TMap<FName,int32> DismantledCounts;
    UPROPERTY(SaveGame) TMap<FName,int32> IndustryCounts;
    UPROPERTY(SaveGame) TArray<FName> ConsumedPickups;
    UPROPERTY(SaveGame) FString ClaimedBase;
    UPROPERTY(SaveGame) bool bHammer=false;
    UPROPERTY(SaveGame) TArray<FName> StarterTools;
    UPROPERTY(SaveGame) TArray<FBWPlacedPiece> BuiltPieces;
    UPROPERTY(SaveGame) bool bVisitedInterior=false;
    UPROPERTY(SaveGame) FVector Position=FVector::ZeroVector;
    UPROPERTY(SaveGame) FRotator Rotation=FRotator::ZeroRotator;
};
