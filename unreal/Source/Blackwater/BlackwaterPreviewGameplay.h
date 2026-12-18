#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "GameFramework/HUD.h"
#include "BlackwaterPreviewGameplay.generated.h"

class UStaticMeshComponent;
class UTextRenderComponent;
enum class EBWPreviewKind : uint8 { Resource, Claim, Travel };

UCLASS()
class BLACKWATER_API ABWPreviewInteractable : public AActor
{
    GENERATED_BODY()
public:
    ABWPreviewInteractable();
    EBWPreviewKind Kind=EBWPreviewKind::Resource;
    FString Label;
    FName Resource;
    int32 Amount=0;
    FName PersistentId=NAME_None;
    bool bConsumed=false;
    void SetConsumed(bool bInConsumed) { bConsumed=bInConsumed; SetActorHiddenInGame(bConsumed); }
    FVector Destination=FVector::ZeroVector;
    bool bEnterInterior=false;
    void Configure(EBWPreviewKind InKind,const FString& InLabel,FName InResource,int32 InAmount,const FVector& InDestination,bool bInEnter);
private:
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Marker;
    UPROPERTY() TObjectPtr<UTextRenderComponent> Caption;
};

UCLASS()
class BLACKWATER_API ABWPreviewHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};
