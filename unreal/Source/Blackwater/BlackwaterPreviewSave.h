#pragma once
#include "CoreMinimal.h"
#include "GameFramework/SaveGame.h"
#include "BlackwaterPreviewSave.generated.h"

// Deliberately separate from any browser save or future production save schema.
UCLASS()
class BLACKWATER_API UBWPreviewSave : public USaveGame
{
    GENERATED_BODY()
public:
    UPROPERTY(SaveGame) int32 SchemaVersion=2;
    UPROPERTY(SaveGame) FString MapName;
    UPROPERTY(SaveGame) TMap<FName,int32> Resources;
    UPROPERTY(SaveGame) TArray<FName> ConsumedPickups;
    UPROPERTY(SaveGame) FString ClaimedBase;
    UPROPERTY(SaveGame) bool bHammer=false;
    UPROPERTY(SaveGame) TArray<FName> StarterTools;
    UPROPERTY(SaveGame) bool bVisitedInterior=false;
    UPROPERTY(SaveGame) FVector Position=FVector::ZeroVector;
    UPROPERTY(SaveGame) FRotator Rotation=FRotator::ZeroRotator;
};
