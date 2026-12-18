#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "BlackwaterBuildPiece.generated.h"

class USceneComponent;
class UStaticMesh;
USTRUCT()
struct FBWPlacedPiece
{
    GENERATED_BODY()
    UPROPERTY(SaveGame) FName Kind=NAME_None;
    UPROPERTY(SaveGame) FVector Ground=FVector::ZeroVector;
    UPROPERTY(SaveGame) int32 QuarterTurn=0;
};

struct FBWBuildDefinition
{
    const TCHAR* Id;
    const TCHAR* Label;
    float W,D,H;
    int32 Wood,Stone,Metal;
};
inline constexpr FBWBuildDefinition BWBuildDefinitions[]={
    {TEXT("wall"),TEXT("Wall"),200.0f,35.0f,280.0f,3,1,0},
    {TEXT("floor"),TEXT("Floor"),200.0f,200.0f,9.0f,2,0,0},
    {TEXT("crate"),TEXT("Crate"),120.0f,120.0f,85.0f,3,0,0},
    {TEXT("light"),TEXT("Lamp"),55.0f,55.0f,235.0f,1,0,2},
    {TEXT("barricade"),TEXT("Barricade"),200.0f,50.0f,120.0f,2,0,2},
    {TEXT("brick_wall"),TEXT("Brick wall"),200.0f,25.0f,280.0f,0,4,0},
    {TEXT("doorway"),TEXT("Open doorway"),200.0f,25.0f,280.0f,1,3,0},
    {TEXT("workbench"),TEXT("Workbench"),160.0f,85.0f,105.0f,4,2,0},
    {TEXT("furnace"),TEXT("Furnace"),115.0f,115.0f,145.0f,0,6,2},
};
inline const FBWBuildDefinition* BWBuildDefinition(FName Kind)
{
    for(const auto& Row:BWBuildDefinitions)if(FName(Row.Id)==Kind)return &Row;
    return nullptr;
}

UCLASS()
class BLACKWATER_API ABWBuildPiece : public AActor
{
    GENERATED_BODY()
public:
    ABWBuildPiece();
    bool Configure(const FBWPlacedPiece& InRecord);
    FBWPlacedPiece Record;
    static bool IsClear(UWorld* World,const FBWPlacedPiece& InRecord,const AActor* Ignore=nullptr);
private:
    UPROPERTY() TObjectPtr<USceneComponent> Scene;
    UPROPERTY() TObjectPtr<UStaticMesh> Cube;
    void Box(const FVector& Center,const FVector& Size,const FLinearColor& Tint);
};
