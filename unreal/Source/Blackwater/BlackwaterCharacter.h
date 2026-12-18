#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "BlackwaterCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UStaticMeshComponent;
class UElasticBandVisual;
class ABWPreviewInteractable;
class ABWBuildPiece;

UCLASS()
class BLACKWATER_API ABlackwaterCharacter : public ACharacter
{
    GENERATED_BODY()
public:
    ABlackwaterCharacter();
    virtual void BeginPlay() override;
    int32 ResourceCount(FName Key) const;
    FString InteractionPrompt() const;
    FString SurvivalNotice() const;
    FString Objective() const;
    FString BaseName() const { return ClaimedBase; }
    bool HasHammer() const { return bHammer; }
    bool HasStarterTool(FName Id) const;
    FString BuildSelection() const;
    int32 StoredResourceCount(FName Key) const;
    bool IsAtBase() const;
#if WITH_DEV_AUTOMATION_TESTS
    friend struct FBWGameplayTestAccess;
#endif
protected:
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
private:
    UPROPERTY(VisibleAnywhere) TObjectPtr<USpringArmComponent> CameraArm;
    UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> FollowCamera;
    UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> PrototypeVisual;
    UPROPERTY(VisibleAnywhere) TObjectPtr<UElasticBandVisual> ElasticVisual;
    TMap<FName,int32> Resources,BaseStock,DismantledCounts;
    void DepositSupplies();
    void WithdrawSupplies();
    void DismantleBuild();
    FString ClaimedBase,Notice;
    float NoticeUntil=0.f;
    int32 CollectedPiles=0;
    bool bHammer=false,bVisitedInterior=false;
    TSet<FName> StarterTools;
    void CraftStarter(FName Id);
    void CraftAxe();
    void CraftPickaxe();
    void CraftShovel();
    void CycleBuild();
    void RotateBuild();
    void PlaceBuild();
    int32 BuildIndex=0, BuildTurn=0;
    UPROPERTY() TArray<TObjectPtr<ABWBuildPiece>> BuiltPieces;
    ABWPreviewInteractable* FindBaseMarker(const FString& Name) const;
    ABWPreviewInteractable* FindInteraction() const;
    void Interact();
    void CraftHammer();
    void SavePreview();
    void LoadPreview();
    void NotifySurvival(const FString& Message);
    float StretchStarted = -1.f;
    void StartStretch();
    void ReleaseStretch();
    void MoveForward(float Value);
    void MoveRight(float Value);
    void Zoom(float Value);
    void StartRun();
    void StopRun();
};
