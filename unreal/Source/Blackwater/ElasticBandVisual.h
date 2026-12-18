#pragma once
#include "CoreMinimal.h"
#include "ProceduralMeshComponent.h"
#include "ElasticBandVisual.generated.h"

// The original browser renderer stores final skin matrices for each animation frame.
// Reuse those data directly instead of inventing a new skeleton or character.
UCLASS()
class BLACKWATER_API UElasticBandVisual : public UProceduralMeshComponent
{
    GENERATED_BODY()
public:
    UElasticBandVisual(const FObjectInitializer& ObjectInitializer);
    bool LoadOriginal();
protected:
    virtual void TickComponent(float DeltaTime,ELevelTick TickType,FActorComponentTickFunction* ThisTickFunction) override;
private:
    struct FClip { int32 Count=0; float Duration=0; TArray<float> Matrices; };
    TMap<FString,FClip> Clips;
    TArray<float> Positions,SourceNormals,Joints,Weights;
    TArray<int32> Triangles;
    TArray<FVector> Posed,Normals;
    TArray<FVector2D> UV;
    TArray<FLinearColor> Colors;
    TArray<FProcMeshTangent> Tangents;
    FString CurrentClip;
    float ClipTime=0,Accumulated=0;
    bool bLoaded=false;
    void Pose(const FClip& Clip,float Time,bool Loop);
};
