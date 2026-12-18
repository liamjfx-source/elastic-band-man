#pragma once

#include "CoreMinimal.h"
#include "Components/ActorComponent.h"
#include "BlackwaterChemicalPoolComponent.generated.h"

class UStaticMeshComponent;
class UNiagaraComponent;
class UMaterialInstanceDynamic;

/**
 * OZ-13 chemical pool presentation only (no damage/gameplay).
 * Visual targets browser hazard palette ~[0.39, 0.65, 0.075] with emissive ripples.
 * Dot places volumes/meshes; Grok owns the look/FX parameters and Niagara recipe.
 */
UCLASS(ClassGroup=(Blackwater), meta=(BlueprintSpawnableComponent))
class BLACKWATERGRAPHICS_API UBlackwaterChemicalPoolComponent : public UActorComponent
{
    GENERATED_BODY()
public:
    UBlackwaterChemicalPoolComponent();

    virtual void BeginPlay() override;
    virtual void TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction) override;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    FVector2D PoolSizeMeters = FVector2D(7.f, 5.f);

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    FLinearColor ToxicColor = FLinearColor(0.39f, 0.65f, 0.075f, 0.82f);

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    float EmissiveIntensity = 2.4f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    float RippleSpeed = 0.85f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    float FlowStrength = 0.35f;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    bool bSpawnNiagaraMist = true;

    UPROPERTY(EditAnywhere, BlueprintReadWrite, Category="Blackwater|Chemical")
    float QualityScale = 1.f;

    UFUNCTION(BlueprintCallable, Category="Blackwater|Chemical")
    void ApplyScalability(float InQualityScale);

    UFUNCTION(BlueprintCallable, Category="Blackwater|Chemical")
    void BindSurfaceMesh(UStaticMeshComponent* Mesh);

protected:
    UPROPERTY(Transient)
    TObjectPtr<UStaticMeshComponent> SurfaceMesh;

    UPROPERTY(Transient)
    TObjectPtr<UMaterialInstanceDynamic> SurfaceMid;

    UPROPERTY(Transient)
    TObjectPtr<UNiagaraComponent> MistFx;

    float TimeSeconds = 0.f;

    void EnsureMaterials();
    void UpdateMaterialParams();
};
