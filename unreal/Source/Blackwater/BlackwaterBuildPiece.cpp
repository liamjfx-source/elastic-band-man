#include "BlackwaterBuildPiece.h"
#include "BlackwaterVisuals.h"
#include "Components/SceneComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "UObject/ConstructorHelpers.h"

ABWBuildPiece::ABWBuildPiece()
{
    PrimaryActorTick.bCanEverTick=false;
    Scene=CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
    SetRootComponent(Scene);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(TEXT("/Engine/BasicShapes/Cube.Cube"));
    if(Shape.Succeeded())Cube=Shape.Object;
}
namespace
{
    struct FPart{FVector Center,Size;};
    TArray<FPart> Parts(const FBWBuildDefinition& D)
    {
        TArray<FPart> Out;
        if(FName(D.Id)==FName(TEXT("doorway")))
        {
            const float Opening=110.f,Clear=220.f,Side=(D.W-Opening)*.5f;
            Out.Add({FVector(-(Opening+Side)*.5f,0,D.H*.5f),FVector(Side,D.D,D.H)});
            Out.Add({FVector( (Opening+Side)*.5f,0,D.H*.5f),FVector(Side,D.D,D.H)});
            Out.Add({FVector(0,0,(Clear+D.H)*.5f),FVector(Opening,D.D,D.H-Clear)});
        }
        else Out.Add({FVector(0,0,D.H*.5f),FVector(D.W,D.D,D.H)});
        return Out;
    }
}
bool ABWBuildPiece::IsClear(UWorld* World,const FBWPlacedPiece& InRecord,const AActor* Ignore)
{
    const auto* D=BWBuildDefinition(InRecord.Kind);
    if(!World||!D||InRecord.Ground.ContainsNaN()||InRecord.QuarterTurn<0||InRecord.QuarterTurn>3)return false;
    FCollisionQueryParams Query;
    if(Ignore)Query.AddIgnoredActor(Ignore);
    const FQuat Rotation=FRotator(0,InRecord.QuarterTurn*90.f,0).Quaternion();
    // Check full reserved footprint, even for open doorways; ignore 1 cm touching faces.
    const FVector Half=FVector(D->W,D->D,D->H)*.5f-FVector(1.f);
    return !World->OverlapBlockingTestByChannel(InRecord.Ground+FVector(0,0,D->H*.5f),Rotation,
        ECC_Pawn,FCollisionShape::MakeBox(Half),Query);
}
void ABWBuildPiece::Box(const FVector& Center,const FVector& Size,const FLinearColor& Tint)
{
    auto* Mesh=NewObject<UStaticMeshComponent>(this);
    AddInstanceComponent(Mesh);
    Mesh->SetupAttachment(Scene);
    Mesh->SetStaticMesh(Cube);
    Mesh->SetRelativeLocation(Center);
    Mesh->SetRelativeScale3D(Size/100.f);
    Mesh->SetCollisionProfileName(TEXT("BlockAll"));
    Mesh->RegisterComponent();
    const bool bStone=Record.Kind==FName(TEXT("brick_wall"))||Record.Kind==FName(TEXT("doorway"));
    const EBWSurfaceKind Surface=bStone?EBWSurfaceKind::MatteBrick:EBWSurfaceKind::WoodTimber;
    if(auto* Mat=BlackwaterCreateSurfaceMID(Mesh,Surface,Tint,Mesh->GetMaterial(0)))
        Mesh->SetMaterial(0,Mat);
}
bool ABWBuildPiece::Configure(const FBWPlacedPiece& InRecord)
{
    const auto* D=BWBuildDefinition(InRecord.Kind);
    if(!D||!Cube)return false;
    Record=InRecord;
    SetActorLocationAndRotation(Record.Ground,FRotator(0,Record.QuarterTurn*90.f,0));
    const FName Kind=Record.Kind;
    const bool bStone=Kind==FName(TEXT("brick_wall"))||Kind==FName(TEXT("doorway"));
    const FLinearColor Tint=bStone?FLinearColor(.39f,.23f,.17f):FLinearColor(.34f,.23f,.12f);
    for(const auto& Part:Parts(*D))Box(Part.Center,Part.Size,Tint);
    if(Kind==FName(TEXT("light")))
    {
        auto* Lamp=NewObject<UPointLightComponent>(this);
        AddInstanceComponent(Lamp);
        Lamp->SetupAttachment(Scene);
        Lamp->SetRelativeLocation(FVector(0,0,D->H+20.f));
        Lamp->SetIntensity(2500.f);
        Lamp->SetAttenuationRadius(650.f);
        Lamp->SetLightColor(FLinearColor(1.f,.79f,.48f));
        Lamp->SetCastShadows(false);
        Lamp->RegisterComponent();
    }
    return true;
}
