#include "BlackwaterCharacter.h"
#include "ElasticBandVisual.h"
#include "Camera/CameraComponent.h"
#include "Components/InputComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "UObject/ConstructorHelpers.h"

ABlackwaterCharacter::ABlackwaterCharacter()
{
    bUseControllerRotationYaw = false;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    GetCharacterMovement()->RotationRate = FRotator(0.f, 540.f, 0.f);
    GetCharacterMovement()->MaxWalkSpeed = 450.f;
    GetCharacterMovement()->JumpZVelocity = 600.f;
    GetCharacterMovement()->AirControl = 0.35f;

    CameraArm = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraArm"));
    CameraArm->SetupAttachment(RootComponent);
    CameraArm->TargetArmLength = 620.f;
    CameraArm->SocketOffset = FVector(0.f, 0.f, 65.f);
    CameraArm->bUsePawnControlRotation = true;
    CameraArm->bDoCollisionTest = true;
    CameraArm->ProbeSize = 14.f;
    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraArm, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;

    // Temporary visual, not a replacement for the approved Elastic Band Man asset.
    PrototypeVisual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("PrototypeVisual"));
    PrototypeVisual->SetupAttachment(RootComponent);
    PrototypeVisual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    PrototypeVisual->SetRelativeScale3D(FVector(0.65f, 0.65f, 1.5f));
    static ConstructorHelpers::FObjectFinder<UStaticMesh> SphereMesh(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if (SphereMesh.Succeeded()) PrototypeVisual->SetStaticMesh(SphereMesh.Object);
    ElasticVisual = CreateDefaultSubobject<UElasticBandVisual>(TEXT("ElasticBandVisual"));
    ElasticVisual->SetupAttachment(RootComponent);
}
void ABlackwaterCharacter::BeginPlay()
{
    Super::BeginPlay();
    if(ElasticVisual->LoadOriginal()) PrototypeVisual->SetVisibility(false);
}
void ABlackwaterCharacter::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis("MoveForward", this, &ABlackwaterCharacter::MoveForward);
    Input->BindAxis("MoveRight", this, &ABlackwaterCharacter::MoveRight);
    Input->BindAxis("Turn", this, &APawn::AddControllerYawInput);
    Input->BindAxis("LookUp", this, &APawn::AddControllerPitchInput);
    Input->BindAxis("Zoom", this, &ABlackwaterCharacter::Zoom);
    Input->BindAction("Jump", IE_Pressed, this, &ACharacter::Jump);
    Input->BindAction("Jump", IE_Released, this, &ACharacter::StopJumping);
    Input->BindAction("Run", IE_Pressed, this, &ABlackwaterCharacter::StartRun);
    Input->BindAction("Run", IE_Released, this, &ABlackwaterCharacter::StopRun);
    Input->BindAction("Stretch", IE_Pressed, this, &ABlackwaterCharacter::StartStretch);
    Input->BindAction("Stretch", IE_Released, this, &ABlackwaterCharacter::ReleaseStretch);
}
void ABlackwaterCharacter::MoveForward(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
        AddMovementInput(FRotationMatrix(FRotator(0.f, Controller->GetControlRotation().Yaw, 0.f)).GetUnitAxis(EAxis::X), Value);
}
void ABlackwaterCharacter::MoveRight(float Value)
{
    if (Controller && !FMath::IsNearlyZero(Value))
        AddMovementInput(FRotationMatrix(FRotator(0.f, Controller->GetControlRotation().Yaw, 0.f)).GetUnitAxis(EAxis::Y), Value);
}
void ABlackwaterCharacter::Zoom(float Value)
{
    CameraArm->TargetArmLength = FMath::Clamp(CameraArm->TargetArmLength - Value * 85.f, 180.f, 2800.f);
}
void ABlackwaterCharacter::StartRun() { GetCharacterMovement()->MaxWalkSpeed = 750.f; }
void ABlackwaterCharacter::StopRun() { GetCharacterMovement()->MaxWalkSpeed = 450.f; }


void ABlackwaterCharacter::StartStretch()
{
    if(GetCharacterMovement()->IsMovingOnGround() && GetWorld()) StretchStarted=GetWorld()->GetTimeSeconds();
}
void ABlackwaterCharacter::ReleaseStretch()
{
    if(StretchStarted<0.f || !GetWorld()) return;
    const float Charge=FMath::Clamp((GetWorld()->GetTimeSeconds()-StretchStarted)/1.25f,0.f,1.f);
    StretchStarted=-1.f;
    if(!GetCharacterMovement()->IsMovingOnGround()) return;
    const FRotator View=Controller?Controller->GetControlRotation():GetActorRotation();
    const FVector Forward=FRotationMatrix(FRotator(0.f,View.Yaw,0.f)).GetUnitAxis(EAxis::X);
    LaunchCharacter(Forward*FMath::Lerp(450.f,1550.f,Charge)+FVector(0,0,FMath::Lerp(520.f,1050.f,Charge)),true,true);
}
