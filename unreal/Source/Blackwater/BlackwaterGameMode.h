#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "BlackwaterGameMode.generated.h"

UCLASS()
class BLACKWATER_API ABlackwaterGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    ABlackwaterGameMode();
    virtual void StartPlay() override;
};
