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
class UPrimitiveComponent;
class UAnimSequence;

UCLASS()
class BLACKWATER_API ABlackwaterCharacter : public ACharacter
{
    GENERATED_BODY()
public:
    ABlackwaterCharacter();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;
    virtual float TakeDamage(float DamageAmount,const FDamageEvent& Event,AController* InstigatorController,AActor* Causer) override;
    UFUNCTION(BlueprintPure, Category="Blackwater|Survival") float GetIntegrity() const {return Integrity;}
    UFUNCTION(BlueprintPure, Category="Blackwater|Survival") bool IsDefeated() const {return Integrity<=0.f;}
    UFUNCTION(BlueprintPure, Category="Blackwater|Survival") FString GrowthName() const;
    UFUNCTION(BlueprintPure, Category="Blackwater|Survival") float ElasticReach() const;
    UFUNCTION(BlueprintCallable, Category="Blackwater|Survival") void ApplyChemicalDamage(float Amount);
    UFUNCTION(BlueprintCallable, Category="Blackwater|Combat") void ElasticLash();
    UFUNCTION(BlueprintPure, Category="Blackwater|Traversal") bool IsGripping() const;
    UFUNCTION(BlueprintCallable, Category="Blackwater|Traversal") void ToggleGrapple();
    UFUNCTION(BlueprintCallable, Category="Blackwater|Traversal") void JumpOrMantle();
    int32 ResourceCount(FName Key) const;
    FString InteractionPrompt() const;
    FString SurvivalNotice() const;
    FString Objective() const;
    FString BaseName() const { return ClaimedBase; }
    bool HasHammer() const { return bHammer; }
    bool HasStarterTool(FName Id) const;
    FString BuildSelection() const;
    UFUNCTION(BlueprintPure,Category="Blackwater|Crafting") FString IndustrySelection() const;
    UFUNCTION(BlueprintCallable,Category="Blackwater|Crafting") void CraftIndustry(FName RecipeId);
    UFUNCTION(BlueprintPure,Category="Blackwater|Crafting") bool HasStationNearby(FName Kind) const;
    UFUNCTION(BlueprintPure,Category="Blackwater|Crafting") int32 ToolTier(FName Gear) const;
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
    UPROPERTY(Transient) TObjectPtr<UAnimSequence> HDWalk;
    UPROPERTY(Transient) TObjectPtr<UAnimSequence> HDRun;
    bool bHDVisual=false;
    uint8 HDMotion=255;
    bool LoadHDVisual();
    void TickHDVisual();
    void TickElasticArms();
    UPROPERTY(Transient) TArray<TObjectPtr<UStaticMeshComponent>> ElasticArmStrands;
    FVector GripAnchor=FVector::ZeroVector;
    float StretchReleasedAt=-100.f;
    FVector StretchDirection=FVector::ForwardVector;
    FVector HDBaseScale=FVector::OneVector;
    FVector HDBaseLocation=FVector::ZeroVector;
    TMap<FName,int32> Resources,BaseStock,DismantledCounts,IndustryCounts;
    int32 IndustryIndex=0;
    void CycleIndustry();
    void CraftSelectedIndustry();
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
    FString UrbanLiftPrompt() const;
    void TravelUrbanFloor(int32 Direction);
    void UrbanFloorUp();
    void UrbanFloorDown();
    void CraftHammer();
    // Nonempty only in an automation fixture; never fall back to user saves.
    FString PreviewTestSlot;
    void SavePreview();
    void LoadPreview();
    void NotifySurvival(const FString& Message);
    enum class EGripPhase : uint8 { None, Pull, Hold, Rise, Cross };
    EGripPhase GripPhase=EGripPhase::None;
    FVector GripHang=FVector::ZeroVector,GripRise=FVector::ZeroVector,GripStand=FVector::ZeroVector;
    TWeakObjectPtr<UPrimitiveComponent> GripSurface;
    bool bMantleQueued=false;
    void TickGrip(float DeltaSeconds);
    void ReleaseGrip();
    bool FindGripTarget(bool bCameraAim=false);
    void ClickGrapple();
    void BeginGrapple(bool bCameraAim);
    bool GripPathClear(const FVector& From,const FVector& To) const;
    float Integrity=100.f,PickupScanDelay=0.f,NextHazardNotice=0.f,NextLash=0.f;
    int32 GrowthStage() const;
    void TickSurvival(float DeltaSeconds);
    void CollectPreviewResource(ABWPreviewInteractable* Item);
    float StretchStarted = -1.f;
    void StartStretch();
    void ReleaseStretch();
    void MoveForward(float Value);
    void MoveRight(float Value);
    void Zoom(float Value);
    void StartRun();
    void StopRun();
};
