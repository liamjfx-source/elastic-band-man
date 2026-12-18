#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "BlackwaterSurvivalActors.generated.h"
class UBoxComponent;
class UStaticMeshComponent;

UCLASS()
class BLACKWATER_API ABWChemicalHazard : public AActor
{
    GENERATED_BODY()
public:
    ABWChemicalHazard();
    virtual void Tick(float DeltaSeconds) override;
    void Configure(const FVector& Extent,float DamagePerSecond=15.f);
private:
    UPROPERTY() TObjectPtr<UBoxComponent> Volume;
    float Rate=15.f;
};

// Stationary preview combat encounter; not a port of the original enemy AI.
UCLASS()
class BLACKWATER_API ABWCombatTarget : public AActor
{
    GENERATED_BODY()
public:
    ABWCombatTarget();
    virtual void Tick(float DeltaSeconds) override;
    virtual float TakeDamage(float DamageAmount,const FDamageEvent& Event,AController* InstigatorController,AActor* Causer) override;
    UFUNCTION(BlueprintPure) float GetIntegrity() const {return Integrity;}
private:
    UPROPERTY() TObjectPtr<UStaticMeshComponent> Mesh;
    float Integrity=100.f;
    float NextStrike=0.f;
};
