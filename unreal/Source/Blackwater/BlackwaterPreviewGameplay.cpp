#include "BlackwaterPreviewGameplay.h"
#include "BlackwaterCharacter.h"
#include "Components/StaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "GameFramework/PlayerController.h"
#include "UObject/ConstructorHelpers.h"

ABWPreviewInteractable::ABWPreviewInteractable()
{
    PrimaryActorTick.bCanEverTick=false;
    Marker=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Marker"));
    SetRootComponent(Marker);
    Marker->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Shape(TEXT("/Engine/BasicShapes/Cube.Cube"));
    if(Shape.Succeeded())Marker->SetStaticMesh(Shape.Object);
    Caption=CreateDefaultSubobject<UTextRenderComponent>(TEXT("Caption"));
    Caption->SetupAttachment(Marker);
    Caption->SetHorizontalAlignment(EHorizTextAligment::EHTA_Center);
    Caption->SetVerticalAlignment(EVerticalTextAligment::EVRTA_TextCenter);
    Caption->SetWorldSize(20.f);
    Caption->SetTextRenderColor(FColor(239,228,155));
    Caption->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void ABWPreviewInteractable::Configure(EBWPreviewKind InKind,const FString& InLabel,FName InResource,int32 InAmount,const FVector& InDestination,bool bInEnter)
{
    Kind=InKind;Label=InLabel;Resource=InResource;Amount=InAmount;Destination=InDestination;bEnterInterior=bInEnter;
    Marker->SetRelativeScale3D(FVector(.38f,.38f,.38f));
    Caption->SetAbsolute(false,false,true);
    Caption->SetWorldScale3D(FVector(1));
    Caption->SetRelativeLocation(FVector(0,0,130.f));
    Caption->SetText(FText::FromString(Label));
    if(UMaterialInterface* Base=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial")))
    {
        if(UMaterialInstanceDynamic* Mat=UMaterialInstanceDynamic::Create(Base,Marker))
        {
            const FLinearColor Tint=Kind==EBWPreviewKind::Travel?FLinearColor(.12f,.55f,.9f):Kind==EBWPreviewKind::Claim?FLinearColor(.15f,.7f,.35f):FLinearColor(.95f,.65f,.13f);
            Mat->SetVectorParameterValue(TEXT("Color"),Tint);Marker->SetMaterial(0,Mat);
        }
    }
}
void ABWPreviewHUD::DrawHUD()
{
    Super::DrawHUD();
    const ABlackwaterCharacter* Player=PlayerOwner?Cast<ABlackwaterCharacter>(PlayerOwner->GetPawn()):nullptr;
    if(!Player||!Canvas||!GEngine)return;
    UFont* Font=GEngine->GetMediumFont();
    if(!Font)return;
    const float W=Canvas->ClipX,H=Canvas->ClipY;
    const FLinearColor Gold(.96f,.80f,.42f),White(.94f,.94f,.92f),Panel(0.015f,.025f,.028f,.78f);
    if(!PlayerOwner->bShowMouseCursor)
    {
        DrawRect(FLinearColor(0,0,0,.75f),W*.5f-3,H*.5f-3,6,6);
        DrawRect(Player->IsGripping()?Gold:White,W*.5f-1,H*.5f-1,2,2);
    }
    DrawRect(Panel,12,12,FMath::Min(W-24.f,470.f),150.f);
    DrawText(FString::Printf(TEXT("BLACKWATER | HP %.0f | %s"),Player->GetIntegrity(),*Player->GrowthName()),Gold,24,21,Font,.90f);
    const FString Bag=FString::Printf(TEXT("Wood %d   Stone %d   Metal %d   Bands %d"),Player->ResourceCount(FName(TEXT("wood"))),Player->ResourceCount(FName(TEXT("stone"))),Player->ResourceCount(FName(TEXT("metal"))),Player->ResourceCount(FName(TEXT("bands"))));
    DrawText(Bag,White,24,46,Font,.82f);
    DrawText(Player->HasHammer()?TEXT("Hammer: crafted"):TEXT("C: hammer (1 wood, 1 stone)"),White,24,70,Font,.82f);
    DrawText(Player->BaseName().IsEmpty()?TEXT("Base: unclaimed"):FString(TEXT("Base: "))+Player->BaseName(),White,24,94,Font,.82f);
    DrawText(Player->Objective(),Gold,24,118,Font,.76f);
    DrawText(FString::Printf(TEXT("Stored W%d S%d M%d%s"),Player->StoredResourceCount(FName(TEXT("wood"))),Player->StoredResourceCount(FName(TEXT("stone"))),Player->StoredResourceCount(FName(TEXT("metal"))),Player->IsAtBase()?TEXT(" | K deposit / J withdraw"):TEXT("")),White,24,140,Font,.76f);
    const FString Prompt=Player->InteractionPrompt();
    if(!Prompt.IsEmpty())
    {
        DrawRect(Panel,W*.19f,H*.77f,W*.62f,39);
        DrawText(Prompt,Gold,W*.20f,H*.78f,Font,1.f);
    }
    const FString Notice=Player->SurvivalNotice();
    if(!Notice.IsEmpty())DrawText(Notice,White,W*.20f,H*.86f,Font,.9f);
    DrawText(FString(TEXT("B Select | R Rotate | V Place | X Reclaim: "))+Player->BuildSelection(),Gold,18,H-74,Font,.72f);
    DrawText(FString::Printf(TEXT("LMB/F Grab / release | Space Climb | Q Lash | Reach %.1f m"),Player->ElasticReach()/100.f),White,18,H-96,Font,.72f);
    DrawText(FString(TEXT("4 Select recipe | 5 Craft: "))+Player->IndustrySelection(),Gold,18,H-118,Font,.72f);
    if(Player->IsDefeated())DrawText(TEXT("CONTAINMENT FAILED - L to reload or restart level"),Gold,W*.22f,H*.48f,Font,1.2f);
    DrawText(TEXT("WASD Move | Shift Run | Space Jump | RMB bounce | E Interact | C Craft"),White,18,H-52,Font,.72f);
    DrawText(FString::Printf(TEXT("1 Axe [%s] | 2 Pickaxe [%s] | 3 Shovel [%s] | P Save | L Load"),
        Player->HasStarterTool(FName(TEXT("stone_axe")))?TEXT("OK"):TEXT("-"),
        Player->HasStarterTool(FName(TEXT("stone_pickaxe")))?TEXT("OK"):TEXT("-"),
        Player->HasStarterTool(FName(TEXT("shovel")))?TEXT("OK"):TEXT("-")),Gold,18,H-31,Font,.72f);
}
