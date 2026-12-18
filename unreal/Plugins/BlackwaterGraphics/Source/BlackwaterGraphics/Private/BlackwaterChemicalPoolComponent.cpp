#include "BlackwaterChemicalPoolComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "NiagaraComponent.h"
#include "NiagaraSystem.h"
#include "UObject/ConstructorHelpers.h"

UBlackwaterChemicalPoolComponent::UBlackwaterChemicalPoolComponent()
{
    PrimaryComponentTick.bCanEverTick = true;
    PrimaryComponentTick.bStartWithTickEnabled = true;
}

void UBlackwaterChemicalPoolComponent::BeginPlay()
{
    Super::BeginPlay();
    EnsureMaterials();
    UpdateMaterialParams();

    if (bSpawnNiagaraMist && QualityScale > 0.15f)
    {
        if (UNiagaraSystem* System = LoadObject<UNiagaraSystem>(nullptr, TEXT("/Game/Blackwater/Graphics/FX/NS_BW_ChemicalMist.NS_BW_ChemicalMist")))
        {
            MistFx = NewObject<UNiagaraComponent>(GetOwner());
            if (MistFx)
            {
                if (USceneComponent* Root = GetOwner()->GetRootComponent())
                {
                    MistFx->SetupAttachment(Root);
                }
                MistFx->SetAsset(System);
                MistFx->SetRelativeLocation(FVector(0.f, 0.f, 12.f));
                MistFx->RegisterComponent();
                MistFx->SetFloatParameter(TEXT("SpawnRate"), 40.f * QualityScale);
                MistFx->SetVariableLinearColor(FName(TEXT("Tint")), ToxicColor);
                MistFx->Activate(true);
            }
        }
        else
        {
            UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: NS_BW_ChemicalMist missing; run editor create script"));
        }
    }
}

void UBlackwaterChemicalPoolComponent::TickComponent(float DeltaTime, ELevelTick TickType, FActorComponentTickFunction* ThisTickFunction)
{
    Super::TickComponent(DeltaTime, TickType, ThisTickFunction);
    TimeSeconds += DeltaTime * RippleSpeed;
    UpdateMaterialParams();
}

void UBlackwaterChemicalPoolComponent::ApplyScalability(float InQualityScale)
{
    QualityScale = FMath::Clamp(InQualityScale, 0.f, 1.f);
    if (MistFx)
    {
        const bool bWant = bSpawnNiagaraMist && QualityScale > 0.15f;
        MistFx->SetFloatParameter(TEXT("SpawnRate"), 40.f * QualityScale);
        if (bWant) MistFx->Activate(true);
        else MistFx->Deactivate();
    }
    PrimaryComponentTick.TickInterval = QualityScale < 0.35f ? 0.05f : 0.f;
    UpdateMaterialParams();
}

void UBlackwaterChemicalPoolComponent::BindSurfaceMesh(UStaticMeshComponent* Mesh)
{
    SurfaceMesh = Mesh;
    EnsureMaterials();
    UpdateMaterialParams();
}

void UBlackwaterChemicalPoolComponent::EnsureMaterials()
{
    if (!SurfaceMesh) return;
    if (SurfaceMid) return;

    UMaterialInterface* Master = LoadObject<UMaterialInterface>(nullptr, TEXT("/Game/Blackwater/Graphics/Materials/M_BW_ChemicalPool.M_BW_ChemicalPool"));
    if (!Master)
    {
        UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: M_BW_ChemicalPool missing; run editor create script"));
        return;
    }
    SurfaceMid = UMaterialInstanceDynamic::Create(Master, this);
    SurfaceMesh->SetMaterial(0, SurfaceMid);
}

void UBlackwaterChemicalPoolComponent::UpdateMaterialParams()
{
    if (!SurfaceMid) return;
    SurfaceMid->SetVectorParameterValue(TEXT("ToxicColor"), ToxicColor);
    SurfaceMid->SetScalarParameterValue(TEXT("EmissiveIntensity"), EmissiveIntensity * FMath::Lerp(0.55f, 1.f, QualityScale));
    SurfaceMid->SetScalarParameterValue(TEXT("RippleTime"), TimeSeconds);
    SurfaceMid->SetScalarParameterValue(TEXT("FlowStrength"), FlowStrength * QualityScale);
    SurfaceMid->SetScalarParameterValue(TEXT("PoolWidth"), PoolSizeMeters.X * 100.f);
    SurfaceMid->SetScalarParameterValue(TEXT("PoolDepth"), PoolSizeMeters.Y * 100.f);
    SurfaceMid->SetScalarParameterValue(TEXT("Opacity"), ToxicColor.A);
}
