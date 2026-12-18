#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "BlackwaterCharacter.generated.h"

class USpringArmComponent;
class UCameraComponent;
class UStaticMeshComponent;
class UElasticBandVisual;

UCLASS()
class BLACKWATER_API ABlackwaterCharacter : public ACharacter
{
    GENERATED_BODY()
public:
    ABlackwaterCharacter();
    virtual void BeginPlay() override;
protected:
    virtual void SetupPlayerInputComponent(UInputComponent* PlayerInputComponent) override;
private:
    UPROPERTY(VisibleAnywhere) TObjectPtr<USpringArmComponent> CameraArm;
    UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> FollowCamera;
    UPROPERTY(VisibleAnywhere) TObjectPtr<UStaticMeshComponent> PrototypeVisual;
    UPROPERTY(VisibleAnywhere) TObjectPtr<UElasticBandVisual> ElasticVisual;
    float StretchStarted = -1.f;
    void StartStretch();
    void ReleaseStretch();
    void MoveForward(float Value);
    void MoveRight(float Value);
    void Zoom(float Value);
    void StartRun();
    void StopRun();
};
