#include "BlackwaterSurvivalActors.h"
#include "BlackwaterCharacter.h"
#include "Components/BoxComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Kismet/GameplayStatics.h"
#include "UObject/ConstructorHelpers.h"

ABWChemicalHazard::ABWChemicalHazard()
{
    PrimaryActorTick.bCanEverTick=true;
    Volume=CreateDefaultSubobject<UBoxComponent>(TEXT("ChemicalVolume"));
    SetRootComponent(Volume);
    Volume->SetCollisionEnabled(ECollisionEnabled::QueryOnly);
    Volume->SetCollisionResponseToAllChannels(ECR_Ignore);
    Volume->SetCollisionResponseToChannel(ECC_Pawn,ECR_Overlap);
    Volume->SetGenerateOverlapEvents(true);
    Volume->SetHiddenInGame(true);
}
void ABWChemicalHazard::Configure(const FVector& Extent,float DamagePerSecond)
{
    Volume->SetBoxExtent(Extent,true);
    Rate=FMath::Max(0.f,DamagePerSecond);
}
void ABWChemicalHazard::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    TArray<AActor*> Overlaps;
    Volume->GetOverlappingActors(Overlaps,ABlackwaterCharacter::StaticClass());
    for(AActor* Actor:Overlaps)
        if(auto* Player=Cast<ABlackwaterCharacter>(Actor))
            Player->ApplyChemicalDamage(Rate*FMath::Min(DeltaSeconds,.25f));
}

ABWCombatTarget::ABWCombatTarget()
{
    PrimaryActorTick.bCanEverTick=true;
    Mesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("PreviewEnemy"));
    SetRootComponent(Mesh);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(TEXT("/Engine/BasicShapes/Sphere.Sphere"));
    if(Shape.Succeeded())Mesh->SetStaticMesh(Shape.Object);
    Mesh->SetRelativeScale3D(FVector(.9,.9,1.4));
    Mesh->SetCollisionProfileName(TEXT("BlockAll"));
}
float ABWCombatTarget::TakeDamage(float DamageAmount,const FDamageEvent& Event,AController* InstigatorController,AActor* Causer)
{
    if(!FMath::IsFinite(DamageAmount)||DamageAmount<=0||Integrity<=0)return 0;
    const float Applied=FMath::Min(Integrity,DamageAmount);
    Integrity-=Applied;
    NextStrike=GetWorld()->GetTimeSeconds()+.55f;
    if(Integrity<=0){SetActorEnableCollision(false);Destroy();}
    return Applied;
}
void ABWCombatTarget::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    auto* Player=Cast<ABlackwaterCharacter>(UGameplayStatics::GetPlayerPawn(this,0));
    if(!Player||Player->IsDefeated()||Integrity<=0||FVector::Dist(GetActorLocation(),Player->GetActorLocation())>225.f)return;
    const float Now=GetWorld()->GetTimeSeconds();
    if(Now<NextStrike)return;
    FCollisionQueryParams Query;Query.AddIgnoredActor(this);Query.AddIgnoredActor(Player);
    if(GetWorld()->LineTraceTestByChannel(GetActorLocation(),Player->GetActorLocation(),ECC_Visibility,Query))return;
    NextStrike=Now+1.25f;
    UGameplayStatics::ApplyDamage(Player,12.f,nullptr,this,nullptr);
}
