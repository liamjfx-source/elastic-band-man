#include "AshwickPreview.h"
#include "BlackwaterPreviewGameplay.h"
#include "BlackwaterVisuals.h"
#include "BlackwaterSurvivalActors.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SceneComponent.h"
#include "Components/TextRenderComponent.h"
#include "Components/PointLightComponent.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Materials/MaterialInterface.h"

namespace
{
enum class ELook : uint8 { Home, Shop, Civic, Pub, Market, Fire, Industrial, Office, Tower };
struct FSite { const TCHAR* Name; float X, Z, Width, Depth; int32 Floors; ELook Look; FColor Wall, Sign; };
// Existing Ashwick centres and height profiles; footprint changes stay within street parcels.
const FSite Sites[] = {
 {TEXT("ASHWICK SCHOOL"),-176,35,13.2f,8,3,ELook::Civic,FColor(147,91,69),FColor(24,60,87)},
 {TEXT("COUNCIL HOUSE"),-151,35,9,9,10,ELook::Office,FColor(100,121,126),FColor(25,43,54)},
 {TEXT("WEST TERRACE"),-190,35,9,8,2,ELook::Home,FColor(139,68,45),FColor(60,38,28)},
 {TEXT("ELM TERRACE"),-119,35,8,8,2,ELook::Home,FColor(103,52,42),FColor(45,55,49)},
 {TEXT("IVY TERRACE"),-94,35,9,8,3,ELook::Home,FColor(120,109,78),FColor(31,65,37)},
 {TEXT("CLINIC"),-190,58,11,8,4,ELook::Civic,FColor(185,181,158),FColor(24,90,94)},
 {TEXT("PHARMACY"),-176,58,7,8,2,ELook::Shop,FColor(114,129,98),FColor(14,111,54)},
 {TEXT("SUPERMARKET"),-151,58,13,9,1,ELook::Market,FColor(139,150,146),FColor(22,66,139)},
 {TEXT("BAKERY"),-119,58,7,8,1,ELook::Shop,FColor(154,100,65),FColor(109,36,28)},
 {TEXT("POST OFFICE"),-94,58,8,8,3,ELook::Civic,FColor(130,76,55),FColor(142,20,25)},
 {TEXT("LIBRARY"),-190,79,10,8,3,ELook::Civic,FColor(169,148,108),FColor(60,45,33)},
 {TEXT("BIRCH TERRACE"),-176,79,8,8,2,ELook::Home,FColor(113,89,72),FColor(62,48,39)},
 {TEXT("CROWN PUB"),-151,79,9,8,2,ELook::Pub,FColor(96,48,43),FColor(61,16,24)},
 {TEXT("POLICE STATION"),-190,110,11,8,4,ELook::Civic,FColor(145,145,137),FColor(15,39,100)},
 {TEXT("WAREHOUSE"),-176,110,12,9,1,ELook::Industrial,FColor(91,109,108),FColor(48,62,65)},
 {TEXT("REPAIR YARD"),-151,110,10,8,1,ELook::Industrial,FColor(110,99,78),FColor(95,55,18)},
 {TEXT("NORTH TERRACE"),-176,130,8,8,3,ELook::Home,FColor(146,107,77),FColor(44,40,32)},
 {TEXT("ASHWICK FLATS"),-151,130,9,9,14,ELook::Tower,FColor(139,140,131),FColor(30,69,68)},
 {TEXT("MARKET HALL"),-119,79,13,8,1,ELook::Market,FColor(156,91,53),FColor(84,30,28)},
 {TEXT("ASHWICK SHOP"),-93,80,8,8,2,ELook::Shop,FColor(116,132,140),FColor(27,77,113)},
 {TEXT("FIRE STATION"),-93,112,13,9,2,ELook::Fire,FColor(153,64,45),FColor(164,20,17)},
 {TEXT("ASHWICK GARAGE"),-119,110,10,8,1,ELook::Industrial,FColor(112,114,105),FColor(45,59,62)}
};
// Existing Blackwater surface locations, not newly invented district IDs.
const FSite BlackwaterSites[]={
 {TEXT("FORESTER CABIN"),-13,36,8,8,1,ELook::Home,FColor(105,74,45),FColor(52,69,41)},
 {TEXT("PUMP STATION"),15,47,8,8,1,ELook::Industrial,FColor(103,109,96),FColor(42,78,80)},
 {TEXT("WORKSHOP"),-17,65,8,8,1,ELook::Industrial,FColor(127,99,70),FColor(90,51,30)},
 {TEXT("RANGER OUTPOST"),24,30,8,8,1,ELook::Home,FColor(99,84,53),FColor(54,73,45)},
 {TEXT("BLACKWATER FARM"),10,76,8,8,1,ELook::Home,FColor(143,111,76),FColor(90,57,30)},
 {TEXT("SAWMILL"),-50,58,8,8,1,ELook::Industrial,FColor(103,80,52),FColor(76,44,27)},
 {TEXT("DEPOT"),52,32,8,8,1,ELook::Industrial,FColor(107,112,104),FColor(49,69,68)},
 {TEXT("RIVER POST"),-33,90,8,8,1,ELook::Home,FColor(108,101,75),FColor(57,86,82)},
 {TEXT("RADIO"),21,90,8,8,1,ELook::Industrial,FColor(108,113,105),FColor(68,73,52)},
 {TEXT("LODGE"),-18,117,8,8,1,ELook::Home,FColor(117,77,48),FColor(52,76,45)},
 {TEXT("SUBSTATION"),32,117,8,8,1,ELook::Industrial,FColor(105,105,95),FColor(113,74,30)}
};
const FColor Concrete(123,123,115), Asphalt(50,55,57), Glass(25,51,61), Steel(68,76,78), Wood(111,77,47), Cream(202,188,151), White(230,230,218);

struct FBuilder
{
    AActor* Root;
    UStaticMesh* Cube;
    UMaterialInterface* PaletteMaterial;
    TMap<uint64, UInstancedStaticMeshComponent*> Batches;
    int32 PieceCount = 0;
    explicit FBuilder(AActor* InRoot, UStaticMesh* InCube, UMaterialInterface* InMaterial) : Root(InRoot), Cube(InCube), PaletteMaterial(InMaterial) {}
    // Browser X/Z metres -> Unreal Y/X centimetres. Local coordinates preserve source grid.
    FVector Pos(float X, float Z, float H) const { return FVector((Z-97.f)*100.f,(X+134.f)*100.f,H*100.f); }
    void PointLamp(float X,float Z,float H,const FLinearColor& Color,float Intensity,float Radius)
    {
        UPointLightComponent* Light=NewObject<UPointLightComponent>(Root);
        Root->AddInstanceComponent(Light);
        Light->SetupAttachment(Root->GetRootComponent());
        Light->SetRelativeLocation(Pos(X,Z,H));
        Light->SetIntensity(Intensity);
        Light->SetAttenuationRadius(Radius);
        Light->SetLightColor(Color);
        Light->SetCastShadows(false);
        Light->RegisterComponent();
    }
    void Box(float X,float Z,float H,float W,float D,float Height,FColor Color,bool Solid=true,EBWSurfaceKind Surface=EBWSurfaceKind::Concrete)
    {
        if(W<=0 || D<=0 || Height<=0) return;
        const uint64 Key=(uint64(Color.DWColor())<<6) | (uint64(Surface)<<1) | uint64(Solid);
        UInstancedStaticMeshComponent*& Batch=Batches.FindOrAdd(Key);
        if(!Batch)
        {
            Batch=NewObject<UInstancedStaticMeshComponent>(Root);
            Root->AddInstanceComponent(Batch);
            Batch->SetupAttachment(Root->GetRootComponent());
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetStaticMesh(Cube);
            Batch->SetCollisionProfileName(Solid?FName(TEXT("BlockAll")):FName(TEXT("NoCollision")));
            // Physically-inspired surface differentiation instead of flat plastic default material.
            // FromSRGBColor keeps authored brick/wood/asphalt hues; FLinearColor(FColor) was washing facades pale in PIE.
            if(UMaterialInstanceDynamic* Mat=BlackwaterCreateSurfaceMID(Batch,Surface,FLinearColor::FromSRGBColor(Color),PaletteMaterial?PaletteMaterial:Cube->GetMaterial(0)))
            {
                Batch->SetMaterial(0,Mat);
            }
            Batch->RegisterComponent();
        }
        Batch->AddInstance(FTransform(FRotator::ZeroRotator,Pos(X,Z,H),FVector(D,W,Height)));
        ++PieceCount;
    }
    void Text(const TCHAR* Name,float X,float Z,float H,float Size,FColor Color)
    {
        UTextRenderComponent* Sign=NewObject<UTextRenderComponent>(Root);
        Root->AddInstanceComponent(Sign);
        Sign->SetupAttachment(Root->GetRootComponent());
        Sign->SetRelativeLocation(Pos(X,Z,H));
        Sign->SetRelativeRotation(FRotator::ZeroRotator);
        Sign->SetHorizontalAlignment(EHorizTextAligment::EHTA_Center);
        Sign->SetVerticalAlignment(EVerticalTextAligment::EVRTA_TextCenter);
        Sign->SetText(FText::FromString(Name));
        Sign->SetTextRenderColor(Color);
        Sign->SetWorldSize(Size*100.f);
        Sign->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Sign->RegisterComponent();
    }
    void Desk(float X,float Z,float W,float D,FColor C)
    {
        Box(X,Z,.77f,W,D,.12f,C,true,EBWSurfaceKind::WoodTimber);
        for(float A:{-1.f,1.f}) for(float B:{-1.f,1.f}) Box(X+A*(W*.5f-.09f),Z+B*(D*.5f-.09f),.36f,.10f,.10f,.72f,Steel,true,EBWSurfaceKind::IndustrialMetal);
    }
    void Rack(float X,float Z,float W,float D,FColor Frame)
    {
        for(int32 I=0;I<4;++I)
        {
            Box(X,Z,.22f+I*.45f,W,D,.09f,Frame,true,EBWSurfaceKind::IndustrialMetal);
            for(int32 J=0;J<3;++J) Box(X+(J-1)*W*.27f,Z,.39f+I*.45f,W*.21f,D*.72f,.24f,J%2?Cream:Wood,false,EBWSurfaceKind::WoodTimber);
        }
        for(float A:{-1.f,1.f}) for(float B:{-1.f,1.f}) Box(X+A*W*.46f,Z+B*D*.43f,.88f,.10f,.10f,1.76f,Frame,true,EBWSurfaceKind::IndustrialMetal);
    }
    void Sofa(float X,float Z,FColor C)
    {
        Box(X,Z,.24f,1.8f,.85f,.46f,C);
        Box(X,Z-.32f,.65f,1.8f,.22f,.66f,C);
        for(float A:{-1.f,1.f}) Box(X+A*.80f,Z,.49f,.24f,.85f,.36f,C);
    }
    void Interior(const FSite& S)
    {
        const float X=S.X,Z=S.Z,A=S.Width*.5f;
        // Keep a clear central entry aisle; furniture clusters along opposing side walls.
        const float L=X-A+1.15f,R=X+A-1.15f;
        const FString N(S.Name);
        if(S.Look==ELook::Home || S.Look==ELook::Tower)
        {
            Sofa(L,Z-1.45f,S.Sign);
            Desk(L,Z+.85f,1.25f,.75f,Wood);
            Box(R,Z-1.5f,.28f,1.3f,1.9f,.52f,Cream);
            Box(R,Z-1.5f,.58f,1.25f,1.8f,.10f,White);
            Box(R,Z+.8f,.48f,.62f,1.7f,.96f,Wood);
            Box(R,Z+.8f,1.0f,.70f,1.75f,.10f,Concrete);
        }
        else if(N==TEXT("ASHWICK SCHOOL"))
        {
            for(float Aisle:{L,R}) for(float Row:{-2.f,0.f,2.f}) {Desk(Aisle,Z+Row,1.35f,.68f,Wood);Box(Aisle,Z+Row+.65f,.24f,.48f,.48f,.48f,Steel);}
            Box(X,Z-S.Depth*.5f+.23f,1.65f,3.6f,.13f,1.1f,White,false);
        }
        else if(N==TEXT("CLINIC"))
        {
            for(float Side:{L,R}) {Box(Side,Z-1.3f,.42f,1.05f,2.0f,.83f,Steel);Box(Side,Z-1.3f,.87f,1.0f,1.9f,.12f,White);Rack(Side,Z+1.55f,1.35f,.55f,White);}
            Desk(X,Z-2.7f,2.2f,.65f,White);
        }
        else if(S.Look==ELook::Pub)
        {
            Box(L,Z, .56f,.75f,4.4f,1.12f,Wood);Box(L,Z,1.16f,.95f,4.55f,.13f,Cream);
            for(float Row:{-2.f,0.f,2.f}){Desk(R,Z+Row,1.1f,.75f,Wood);Box(R-.8f,Z+Row,.26f,.42f,.42f,.52f,S.Sign);}
            Rack(L,Z-2.65f,1.15f,.45f,Wood);
        }
        else if(S.Look==ELook::Shop || S.Look==ELook::Market || S.Look==ELook::Industrial || S.Look==ELook::Fire || N==TEXT("LIBRARY"))
        {
            for(float Side:{L,R}) for(float Row:{-2.f,.2f}) Rack(Side,Z+Row,1.55f,.75f,Steel);
            Desk(R,Z+2.45f,1.55f,.70f,S.Look==ELook::Industrial?Steel:Wood);
            if(S.Look==ELook::Industrial || S.Look==ELook::Fire) {Box(L,Z+2.0f,.42f,1.0f,1.1f,.84f,S.Sign);Box(L,Z+2.0f,.90f,1.05f,1.15f,.12f,Steel);}
        }
        else
        {
            Desk(L,Z-1.55f,1.6f,.8f,Wood);Desk(R,Z-1.55f,1.6f,.8f,Wood);
            Rack(L,Z+1.1f,1.4f,.7f,Steel);Sofa(R,Z+1.2f,S.Sign);
        }
    }
    void Building(const FSite& S)
    {
        const float X=S.X,Z=S.Z,W=S.Width,D=S.Depth,Half=W*.5f,Front=Z+D*.5f,Back=Z-D*.5f,Floor=3.2f;
        const EBWSurfaceKind WallKind=(S.Look==ELook::Home || S.Look==ELook::Pub || S.Look==ELook::Civic || S.Look==ELook::Fire)?EBWSurfaceKind::MatteBrick:EBWSurfaceKind::Concrete;
        const FColor WarmGlass(216,168,94);
        Box(X,Z,.04f,W,D,.08f,Concrete,true,EBWSurfaceKind::Concrete);
        for(int32 K=0;K<S.Floors;++K)
        {
            const float H=K*Floor;
            const float Inset=(S.Look==ELook::Tower && K>=9)?.55f:(S.Look==ELook::Office && K>=7)?.45f:0.f;
            const float A=Half-Inset,B=D*.5f-Inset;
            if(K>0) Box(X,Z,H-.12f,2*A,2*B,.24f,Concrete,true,EBWSurfaceKind::Concrete);
            for(float Side:{-1.f,1.f}) Box(X+Side*(A-.12f),Z,H+1.55f,.24f,2*B,3.1f,S.Wall,true,WallKind);
            Box(X,Z-B+.12f,H+1.55f,2*A,.24f,3.1f,S.Wall,true,WallKind);
            const float Door=K==0?(S.Look==ELook::Fire || S.Look==ELook::Market?3.3f:2.3f):0.f;
            if(Door>0)
            {
                const float Span=(2*A-Door)*.5f;
                for(float Side:{-1.f,1.f}) Box(X+Side*(Door*.5f+Span*.5f),Z+B-.12f,H+1.55f,Span,.24f,3.1f,S.Wall,true,WallKind);
                Box(X,Z+B-.12f,H+2.95f,Door,.24f,.30f,S.Wall,true,WallKind);
            }
            else Box(X,Z+B-.12f,H+1.55f,2*A,.24f,3.1f,S.Wall,true,WallKind);
            const bool Ribbon=S.Look==ELook::Office || S.Look==ELook::Tower;
            const int32 Windows=FMath::Max(2,FMath::FloorToInt(2*A/(Ribbon?1.5f:2.f)));
            for(int32 I=0;I<Windows;++I)
            {
                const float WX=X-A+(I+.5f)*2*A/Windows;
                if(K==0 && FMath::Abs(WX-X)<Door*.5f+.75f)continue;
                // Deterministic sparse warm interior glow on select windows for dusk realism.
                const bool bLitWindow=((FMath::Abs(FMath::RoundToInt(X))+I*7+K*13)%9==0);
                Box(WX,Z+B+.015f,H+1.64f,Ribbon?2*A/Windows-.13f:1.25f,.045f,1.3f,bLitWindow?WarmGlass:Glass,false,bLitWindow?EBWSurfaceKind::LitWindowGlass:EBWSurfaceKind::WindowGlass);
                Box(WX,Z+B+.06f,H+.95f,1.45f,.14f,.10f,Cream,false,EBWSurfaceKind::Concrete);
                Box(WX,Z+B+.05f,H+2.29f,1.45f,.13f,.10f,Cream,false,EBWSurfaceKind::Concrete);
                if(S.Look==ELook::Civic)for(float Side:{-1.f,1.f})Box(WX+Side*.66f,Z+B+.05f,H+1.64f,.10f,.13f,1.30f,Cream,false,EBWSurfaceKind::Concrete);
                if(S.Look==ELook::Home && (I+K)%3==0) for(float Row:{1.36f,1.85f})Box(WX,Z+B+.09f,H+Row,1.28f,.10f,.13f,Wood,false,EBWSurfaceKind::WoodTimber);
                if(S.Look==ELook::Home)Box(WX,Z+B+.06f,H+1.60f,.055f,.09f,1.3f,Cream,false,EBWSurfaceKind::Concrete);
                if(S.Look==ELook::Tower && K>0 && I%2==0)
                {
                    Box(WX,Z+B+.48f,H+.08f,1.42f,.95f,.16f,Concrete,false,EBWSurfaceKind::Concrete);
                    Box(WX,Z+B+.88f,H+.56f,1.42f,.09f,.82f,Steel,false,EBWSurfaceKind::IndustrialMetal);
                }
            }
            // Side and rear elevations are no longer blank walls.
            const int32 SideWindows=FMath::Max(2,FMath::FloorToInt(2*B/2.f));
            for(float Side:{-1.f,1.f})
            {
                for(int32 I=0;I<SideWindows;++I)
                {
                    const float WZ=Z-B+(I+.5f)*2*B/SideWindows;
                    Box(X+Side*(A+.018f),WZ,H+1.64f,.045f,Ribbon?1.65f:1.14f,1.27f,Glass,false,EBWSurfaceKind::WindowGlass);
                    Box(X+Side*(A+.055f),WZ,H+.95f,.14f,1.32f,.10f,Cream,false,EBWSurfaceKind::Concrete);
                }
                Box(X+Side*(A+.02f),Z,H+3.06f,.14f,2*B,.18f,Concrete,false,EBWSurfaceKind::Concrete);
            }
            for(int32 I=0;I<Windows;++I)
            {
                const float WX=X-A+(I+.5f)*2*A/Windows;
                Box(WX,Z-B-.025f,H+1.64f,1.25f,.045f,1.27f,Glass,false,EBWSurfaceKind::WindowGlass);
            }
            Box(X,Z+B+.03f,H+3.06f,2*A,.14f,.18f,Concrete,false,EBWSurfaceKind::Concrete);
            if(S.Look==ELook::Home || S.Look==ELook::Pub || S.Look==ELook::Civic)
            {
                // Shallow horizontal courses, no collision; use existing colour palette.
                const FColor Mortar(96,91,80);
                for(int32 Row=1;Row<11;++Row)
                {
                    const float Y=H+Row*.27f;
                    if(K==0)
                    {
                        const float Span=(2*A-Door)*.5f;
                        for(float Side:{-1.f,1.f})Box(X+Side*(Door*.5f+Span*.5f),Z+B+.004f,Y,Span,.01f,.022f,Mortar,false,EBWSurfaceKind::MatteBrick);
                    }
                    else Box(X,Z+B+.004f,Y,2*A,.01f,.022f,Mortar,false,EBWSurfaceKind::MatteBrick);
                }
            }
        }
        const float Roof=S.Floors*Floor;
        const float RInset=S.Look==ELook::Tower?.55f:S.Look==ELook::Office?.45f:0.f;
        Box(X,Z,Roof-.10f,W-2*RInset,D-2*RInset,.20f,Concrete,true,EBWSurfaceKind::Concrete);
        if(S.Look==ELook::Home) for(float Side:{-1.f,1.f}) Box(X+Side*(Half-1),Z-1,Roof+.65f,.65f,.78f,1.3f,S.Wall,true,EBWSurfaceKind::MatteBrick);
        if(S.Look==ELook::Tower || S.Look==ELook::Office)
        {
            Box(X-1,Z-1,Roof+.75f,2.2f,2.0f,1.5f,Steel,true,EBWSurfaceKind::IndustrialMetal);
            Box(X+1.2f,Z-1,Roof+2.f,.12f,.12f,4.f,Steel,false,EBWSurfaceKind::IndustrialMetal);
        }
        if(S.Look==ELook::Industrial || S.Look==ELook::Market) for(float Side:{-1.f,1.f}) Box(X+Side*W*.24f,Z-1,Roof+.40f,1.4f,2.1f,.80f,Steel,true,EBWSurfaceKind::IndustrialMetal);
        const float BoardW=W*.91f,SignH=Roof>3.3f?3.40f:2.86f;
        Box(X,Front+.18f,SignH,BoardW,.24f,.90f,S.Sign,false,EBWSurfaceKind::IndustrialMetal);
        Text(S.Name,X,Front+.32f,SignH,FMath::Min(.72f,BoardW/(FMath::Max(1,FCString::Strlen(S.Name))*.63f)),White);
        if(S.Look==ELook::Shop || S.Look==ELook::Pub || S.Look==ELook::Market)
        {
            for(int32 I=0;I<12;++I)Box(X-W*.45f+(I+.5f)*W*.9f/12,Front+.55f,2.52f,W*.9f/12-.01f,1.05f,.15f,I%2?Cream:S.Sign,false,EBWSurfaceKind::MatteBrick);
        }
        if(FString(S.Name)==TEXT("PHARMACY"))
        {
            Box(X+Half-.6f,Front+.35f,4.35f,1.1f,.22f,.33f,FColor(30,240,98),false,EBWSurfaceKind::EmissiveSign);
            Box(X+Half-.6f,Front+.35f,4.35f,.33f,.22f,1.1f,FColor(30,240,98),false,EBWSurfaceKind::EmissiveSign);
        }
        if(S.Look==ELook::Fire) for(float Side:{-1.f,1.f})Box(X+Side*(Half-1.0f),Front+.03f,1.5f,1.4f,.16f,2.75f,S.Sign,false,EBWSurfaceKind::IndustrialMetal);
        if(S.Look==ELook::Civic)for(float Side:{-1.f,1.f})Box(X+Side*(Half-.35f),Front+.12f,1.52f,.3f,.42f,3.04f,Cream,false,EBWSurfaceKind::Concrete);
        // Dedicated street-facing identity features; avoid blocking the central entry.
        const FString Name(S.Name);
        if(Name==TEXT("CROWN PUB"))
        {
            Box(X+Half-.7f,Front+.65f,3.12f,.12f,1.2f,.10f,Steel,false,EBWSurfaceKind::IndustrialMetal);
            Box(X+Half-.7f,Front+1.08f,2.78f,.18f,.72f,.68f,S.Sign,false,EBWSurfaceKind::WoodTimber);
            for(float Side:{-1.f,1.f})Box(X+Side*1.65f,Front+.20f,2.30f,.25f,.28f,.44f,FColor(239,176,75),false,EBWSurfaceKind::EmissiveWarm);
            PointLamp(X,Front+1.0f,2.6f,FLinearColor(1.f,.70f,.34f),1800.f,750.f);
        }
        if(Name==TEXT("SUPERMARKET") || Name==TEXT("ASHWICK SHOP"))
        {
            for(float Side:{-1.f,1.f})
            {
                const float WX=X+Side*(W*.30f);
                Box(WX,Front+.06f,1.48f,W*.26f,.10f,2.0f,Glass,false,EBWSurfaceKind::WindowGlass);
                for(float Mullion:{-1.f,0.f,1.f})Box(WX+Mullion*W*.115f,Front+.13f,1.48f,.06f,.10f,2.06f,Steel,false,EBWSurfaceKind::IndustrialMetal);
            }
        }
        if(Name==TEXT("POLICE STATION"))for(float Side:{-1.f,1.f})
            Box(X+Side*1.75f,Front+.22f,2.45f,.36f,.38f,.27f,FColor(38,95,230),false,EBWSurfaceKind::EmissiveSign);
        if(Name==TEXT("CLINIC"))
        {
            Box(X+Half-.8f,Front+.30f,4.24f,1.0f,.12f,.32f,FColor(202,30,30),false,EBWSurfaceKind::EmissiveSign);
            Box(X+Half-.8f,Front+.30f,4.24f,.32f,.12f,1.0f,FColor(202,30,30),false,EBWSurfaceKind::EmissiveSign);
        }
        if(S.Look==ELook::Industrial || S.Look==ELook::Fire)
        {
            for(float Side:{-1.f,1.f})for(int32 Row=0;Row<9;++Row)
                Box(X+Side*(Half-1.0f),Front+.135f,.28f+Row*.28f,1.42f,.055f,.045f,Steel,false,EBWSurfaceKind::IndustrialMetal);
        }
        if(S.Look==ELook::Home)
        {
            // Different porch and chimney arrangements break up the shared shell.
            const float RoofSpan=W*.86f;
            for(int32 Step=0;Step<4;++Step)
            {
                const float Width=RoofSpan*(1.f-Step*.21f);
                Box(X,Z,Roof+.10f+Step*.22f,Width,D+.28f,.24f,FColor(73,67,61),false,EBWSurfaceKind::CaveRock);
            }
            Box(X,Front+.48f,2.58f,2.75f,1.15f,.18f,S.Sign,false,EBWSurfaceKind::WoodTimber);
        }
        Interior(S);
    }
};
}
void BlackwaterSpawnAshwickPreview(UWorld* World,const FVector& Origin,bool bImportedSurface)
{
    if(!World)return;
    UStaticMesh* Cube=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube.Cube"));
    if(!Cube){UE_LOG(LogTemp,Error,TEXT("Ashwick preview: cube unavailable"));return;}
    AActor* Root=World->SpawnActor<AActor>();
    if(!Root)return;
    USceneComponent* Scene=NewObject<USceneComponent>(Root,TEXT("AshwickPreviewRoot"));
    Root->AddInstanceComponent(Scene);
    Root->SetRootComponent(Scene);
    Scene->RegisterComponent();
    Root->SetActorLocation(Origin);
    UMaterialInterface* Palette=LoadObject<UMaterialInterface>(nullptr,TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial"));
    if(!Palette)
    {
        UE_LOG(LogTemp,Warning,TEXT("Ashwick: BasicShapeMaterial missing; using mesh material fallback"));
    }
    else
    {
        TArray<FMaterialParameterInfo> Params;
        TArray<FGuid> Ids;
        Palette->GetAllVectorParameterInfo(Params,Ids);
        bool bHasColor=false;
        for(const FMaterialParameterInfo& Param:Params) if(Param.Name==FName(TEXT("Color"))) bHasColor=true;
        if(!bHasColor)
        {
            UE_LOG(LogTemp,Warning,TEXT("Ashwick: palette material has no Color vector parameter"));
        }
        else
        {
            UE_LOG(LogTemp,Display,TEXT("Ashwick: explicit palette material Color parameter verified"));
        }
    }
    FBuilder B(Root,Cube,Palette);
    BlackwaterEnsureAtmosphereRig(World,Origin,bImportedSurface);
    const FColor Soil(72,78,53),Dirt(101,91,70),Bark(77,56,39),Needles(33,66,41),Rock(94,97,89),Toxic(57,164,55);
    const FVector2D Entrances[]={{0,18},{30,69},{-59,38},{56,60},{-54,119},{51,123}};
    const TCHAR* PortalNames[]={TEXT("RESEARCH BUNKER"),TEXT("QUARRY SHAFT"),TEXT("FROST LAB"),TEXT("ECHO GROTTO"),TEXT("SALT CAVERN"),TEXT("RELAY LAB")};
    FRandomStream Forest(18062026);
    int32 TreeCount=0;
    // The imported R3 surface already has mesh actors and hidden collision.
    // Native preview markers, bunker, hazards and underground rooms remain.
    if(!bImportedSurface)
    {
    B.Box(-134,76.5f,-.15f,134,123,.30f,Concrete,true,EBWSurfaceKind::Concrete);
    for(float Z:{48.f,68.f,89.f,97.f,119.f,136.f})
    {
        B.Box(-134,Z,.035f,132,4.8f,.07f,Asphalt,true,EBWSurfaceKind::WetAsphalt);
        for(float Side:{-1.f,1.f}) B.Box(-134,Z+Side*3.0f,.08f,132,1.15f,.10f,Concrete,true,EBWSurfaceKind::Concrete);
        for(float X=-197;X<-70;X+=5) B.Box(X,Z,.079f,2.0f,.10f,.008f,Cream,false,EBWSurfaceKind::Concrete);
    }
    for(float X:{-163.f,-134.f})
    {
        B.Box(X,76.5f,.036f,4.6f,121,.07f,Asphalt,true,EBWSurfaceKind::WetAsphalt);
        for(float Z=19;Z<136;Z+=5) B.Box(X,Z,.080f,.10f,2.0f,.008f,Cream,false,EBWSurfaceKind::Concrete);
    }
    for(const FSite& S:Sites)B.Building(S);
    for(float X:{-138.f,-167.f})for(float Z:{30.f,54.f,74.f,104.f,126.f})
    {
        B.Box(X,Z,1.75f,.16f,.16f,3.5f,Steel,true,EBWSurfaceKind::IndustrialMetal);
        B.Box(X+.28f,Z,3.55f,.75f,.25f,.18f,Steel,true,EBWSurfaceKind::IndustrialMetal);
        B.Box(X+.48f,Z,3.44f,.26f,.25f,.07f,FColor(255,196,112),false,EBWSurfaceKind::EmissiveWarm);
        // Warm sodium-vapour streetlight pools onto wet asphalt (no shadows for mobile perf).
        B.PointLamp(X+.48f,Z,3.15f,FLinearColor(1.f,.68f,.32f),3400.f,1200.f);
    }
    for(float X:{-183.f,-112.f,-105.f}) 
    {
        B.Box(X,105,.48f,1.8f,4.1f,.66f,FColor(92,64,50),true,EBWSurfaceKind::IndustrialMetal);
        B.Box(X,105-.25f,1.04f,1.5f,2.0f,.52f,Glass,true,EBWSurfaceKind::WindowGlass);
        for(float A:{-1.f,1.f})for(float D:{-1.f,1.f}) B.Box(X+A*.90f,105+D*1.35f,.26f,.20f,.55f,.52f,Steel,true,EBWSurfaceKind::IndustrialMetal);
    }
    B.Box(-134,100.1f,1.6f,5.3f,.18f,1.0f,FColor(26,55,59),false,EBWSurfaceKind::IndustrialMetal);
    B.Text(TEXT("ASHWICK"),-134,100.21f,1.6f,.68f,White);
    // Seamless eastern district using the canonical 134 x 123 metre bounds.

    B.Box(0,76.5f,-.16f,134,123,.32f,Soil,true,EBWSurfaceKind::CaveRock);
    const float Roads[][4]={{0,49,7,68},{0,110,7,54},{-50,80,4,26},{52,65,4,51},{0,97,134,5},{0,125,76,4}};
    for(const auto& Road:Roads) B.Box(Road[0],Road[1],.035f,Road[2],Road[3],.07f,Dirt,true,EBWSurfaceKind::Concrete);
    for(float X=-65;X<=65;X+=5)B.Box(X,97,.079f,2,.10f,.008f,Cream,false,EBWSurfaceKind::Concrete);
    for(const FSite& S:BlackwaterSites)B.Building(S);
    // Warm beacon lamps at Blackwater crossroads and research bunker approach.
    for(const FVector2D& LampXY:TArray<FVector2D>{{0.f,97.f},{-13.f,42.f},{15.f,53.f},{0.f,22.f}})
    {
        B.Box(LampXY.X+3.2f,LampXY.Y,1.75f,.16f,.16f,3.5f,Steel,true,EBWSurfaceKind::IndustrialMetal);
        B.Box(LampXY.X+3.2f,LampXY.Y,3.52f,.28f,.28f,.12f,FColor(255,196,112),false,EBWSurfaceKind::EmissiveWarm);
        B.PointLamp(LampXY.X+3.2f,LampXY.Y,3.2f,FLinearColor(1.f,.70f,.34f),3000.f,1200.f);
    }

    // Actual cone/cylinder engine meshes for trees, batched separately from cubes.
    auto TreeBatch=[&](const TCHAR* Asset,FColor Tint,bool Solid,EBWSurfaceKind Surface)->UInstancedStaticMeshComponent*
    {
        UStaticMesh* MeshAsset=LoadObject<UStaticMesh>(nullptr,Asset);
        if(!MeshAsset)return nullptr;
        UInstancedStaticMeshComponent* Batch=NewObject<UInstancedStaticMeshComponent>(Root);
        Root->AddInstanceComponent(Batch);
        Batch->SetupAttachment(Scene);
        Batch->SetMobility(EComponentMobility::Movable);
        Batch->SetStaticMesh(MeshAsset);
        Batch->SetCollisionProfileName(Solid?FName(TEXT("BlockAll")):FName(TEXT("NoCollision")));
        if(UMaterialInstanceDynamic* Mat=BlackwaterCreateSurfaceMID(Batch,Surface,FLinearColor::FromSRGBColor(Tint),Palette))
        {
            Batch->SetMaterial(0,Mat);
        }
        Batch->RegisterComponent();return Batch;
    };
    UInstancedStaticMeshComponent* Trunks=TreeBatch(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"),Bark,true,EBWSurfaceKind::WoodTimber);
    UInstancedStaticMeshComponent* Crowns=TreeBatch(TEXT("/Engine/BasicShapes/Cone.Cone"),Needles,false,EBWSurfaceKind::PineFoliage);


    for(int32 I=0;I<950 && TreeCount<280;++I)
    {
        const float X=Forest.FRandRange(-65.f,65.f),Z=Forest.FRandRange(17.f,136.f);
        bool bClear=true;
        for(const auto& Road:Roads)if(FMath::Abs(X-Road[0])<Road[2]*.5f+1.6f&&FMath::Abs(Z-Road[1])<Road[3]*.5f+1.6f)bClear=false;
        for(const FSite& S:BlackwaterSites)if(FMath::Abs(X-S.X)<S.Width*.5f+3.f&&FMath::Abs(Z-S.Z)<S.Depth*.5f+4.f)bClear=false;
        for(const FVector2D& E:Entrances)if(FVector2D::Distance(E,FVector2D(X,Z))<6.f)bClear=false;
        if(FMath::Abs(X-30.f)<8.f&&FMath::Abs(Z-69.f)<9.f)bClear=false;
        if(!bClear)continue;
        const float H=Forest.FRandRange(5.f,9.f);
        if(Trunks)Trunks->AddInstance(FTransform(FRotator::ZeroRotator,B.Pos(X,Z,H*.36f),FVector(.37f,.37f,H*.72f)));
        if(Crowns)for(int32 Tier=0;Tier<3;++Tier)
        {
            const float W=(3.3f-Tier*.65f)*H/7.f;
            Crowns->AddInstance(FTransform(FRotator::ZeroRotator,B.Pos(X,Z,H*(.46f+Tier*.19f)),FVector(W,W,H*.44f)));
        }
        ++TreeCount;
    }

    // Six labelled landmarks from the original surface. These are physical
    // entrance previews; only the central bunker corridor is connected today.

    for(int32 I=0;I<6;++I)
    {
        const float X=Entrances[I].X,Z=Entrances[I].Y;
        B.Box(X,Z,.06f,5.4f,4.2f,.12f,Concrete);
        for(float Side:{-1.f,1.f})B.Box(X+Side*2.1f,Z,1.6f,.65f,.9f,3.2f,Rock);
        B.Box(X,Z,3.1f,4.9f,1.0f,.38f,Steel);
        B.Box(X,Z+.58f,3.0f,4.9f,.18f,.68f,FColor(48,64,52),false);
        B.Text(PortalNames[I],X,Z+.69f,3.0f,.34f,White);
    }
    // Radio mast, fenced substation equipment and quarry excavation set pieces.
    for(float Side:{-1.f,1.f})B.Box(21+Side*1.1f,87,5.3f,.2f,.2f,10.6f,Steel);
    for(int32 I=0;I<8;++I)B.Box(21,87,1.1f+I*1.2f,2.35f,.16f,.13f,Steel,false);
    for(float X:{29.f,32.f,35.f}){B.Box(X,111,1.2f,1.6f,1.6f,2.4f,Steel);B.Box(X,111,2.6f,1.3f,1.3f,.4f,Rock);}
    for(int32 I=0;I<18;++I)
    {
        const float Angle=I*2.399963f;
        B.Box(30+FMath::Cos(Angle)*6.5f,69+FMath::Sin(Angle)*7.2f,.5f,1.6f,1.5f,1.0f,Rock);
    }

    } // imported surface skips duplicate procedural buildings and vegetation

    // Connected bunker and cave blockout south of the surface at their original
    // coordinate ranges. Real interiors, corridor clearance and distinct lighting
    // are the first native environment, not a port of the old mission scripts.
    B.Box(0,-5,-.20f,17,40,.40f,Concrete);
    for(float Side:{-1.f,1.f})B.Box(Side*8.4f,-5,2.3f,.35f,40,4.6f,Steel);
    B.Box(0,-5,4.7f,17,40,.30f,Rock);
    for(float Side:{-1.f,1.f})B.Box(Side*5.0f,14.5f,2.3f,6.7f,.40f,4.6f,Rock);
    B.Box(0,14.5f,4.0f,3.3f,.4f,1.2f,Steel);
    for(float Z:{7.f,-2.f,-11.f,-20.f})
    {
        for(float Side:{-1.f,1.f})
        {
            B.Rack(Side*6.6f,Z,1.8f,.8f,Steel);
            B.Desk(Side*4.3f,Z-2.0f,1.8f,.8f,Concrete);
            B.Box(Side*4.3f,Z-2.3f,1.12f,.60f,.12f,.55f,Glass,false,EBWSurfaceKind::WindowGlass);
        }
        B.Box(0,Z,4.4f,1.8f,.24f,.12f,FColor(191,226,199),false,EBWSurfaceKind::EmissiveSign);
        B.PointLamp(0,Z,4.0f,FLinearColor(.74f,.94f,.82f),2500.f,1200.f);
    }
    B.Text(TEXT("LABORATORY A"),0,14.76f,3.7f,.45f,White);
    B.Box(0,-60,-.2f,20,70,.4f,Rock,true,EBWSurfaceKind::CaveRock);
    for(int32 I=0;I<14;++I)
    {
        const float Z=-28.f-I*4.8f;
        for(float Side:{-1.f,1.f})
        {
            const float W=Forest.FRandRange(2.4f,4.5f);
            B.Box(Side*9.0f,Z,2.45f,W,5.1f,4.9f,Rock,true,EBWSurfaceKind::CaveRock);
            B.Box(Side*7.6f,Z,4.65f,5.0f,5.1f,.55f,Rock,true,EBWSurfaceKind::CaveRock);
        }
        B.Box(0,Z,5.3f,11,5.1f,.35f,Rock,true,EBWSurfaceKind::CaveRock);
    }
    for(float Z:{-34.f,-54.f,-74.f})
    {
        // Dim cool-slate cave ceiling fill so rock walls and walkway remain ominously readable.
        B.PointLamp(2.0f,Z,3.8f,FLinearColor(.42f,.56f,.68f),1350.f,1800.f);
    }
    for(float Z:{-41.f,-60.f,-80.f})
    {
        // Visible glowing OZ-13 hazard pools with animated ripples and toxic cave wall illumination.
        B.Box(-5.4f,Z,.024f,5.8f,7,.045f,Toxic,false,EBWSurfaceKind::ChemicalOZ13);
        if(auto* Hazard=World->SpawnActor<ABWChemicalHazard>(Origin+B.Pos(-5.4f,Z,.25f),FRotator::ZeroRotator))
            Hazard->Configure(FVector(290,350,25),15.f);
        B.PointLamp(-5.4f,Z,1.4f,FLinearColor(.14f,.95f,.24f),2400.f,1100.f);
        B.Box(-2.45f,Z,.10f,.18f,7,.2f,Rock,true,EBWSurfaceKind::CaveRock);
    }
    B.Box(0,-95,2.5f,20,.45f,5,Rock,true,EBWSurfaceKind::CaveRock);
    B.Text(TEXT("OZ-13 CAVE NETWORK"),0,-25.2f,3.7f,.43f,White);
    World->SpawnActor<ABWCombatTarget>(Origin+B.Pos(2.f,-34.f,.75f),FRotator::ZeroRotator);
    // Native preview interaction markers, all using the exact world origin.
    auto MarkerAt=[&](float X,float Z,float H,EBWPreviewKind Kind,const FString& Label,FName Resource,int32 Amount,FVector Destination,bool Enter)
    {
        const FVector Location=Origin+B.Pos(X,Z,H);
        if(ABWPreviewInteractable* MarkerActor=World->SpawnActor<ABWPreviewInteractable>(Location,FRotator::ZeroRotator))
        {
            MarkerActor->Configure(Kind,Label,Resource,Amount,Destination,Enter);
            // Authored coordinates, not runtime actor names or absolute world position.
            if(Kind==EBWPreviewKind::Resource)
                MarkerActor->PersistentId=FName(*FString::Printf(TEXT("pickup_%s_%d_%d_%d"),*Resource.ToString(),
                    FMath::RoundToInt(X*100.f),FMath::RoundToInt(Z*100.f),FMath::RoundToInt(H*100.f)));
        }
    };
    const FName WoodKey(TEXT("wood")),StoneKey(TEXT("stone")),MetalKey(TEXT("metal")),BandKey(TEXT("bands"));
    // Starter supplies near the spawn road; repeated elsewhere at building approaches.
    MarkerAt(-137,101,.5f,EBWPreviewKind::Resource,TEXT("wood"),WoodKey,3,FVector::ZeroVector,false);
    MarkerAt(-131,103,.5f,EBWPreviewKind::Resource,TEXT("stone"),StoneKey,3,FVector::ZeroVector,false);
    MarkerAt(-137,105,.5f,EBWPreviewKind::Resource,TEXT("metal"),MetalKey,3,FVector::ZeroVector,false);
    for(const FSite& S:Sites)
    {
        MarkerAt(S.X,S.Z+S.Depth*.5f+1.1f,.55f,EBWPreviewKind::Claim,S.Name,NAME_None,0,FVector::ZeroVector,false);
        MarkerAt(S.X+S.Width*.36f,S.Z+S.Depth*.5f+1.0f,.5f,EBWPreviewKind::Resource,TEXT("metal"),MetalKey,2,FVector::ZeroVector,false);
    }
    for(const FSite& S:BlackwaterSites)
    {
        MarkerAt(S.X,S.Z+S.Depth*.5f+1.1f,.55f,EBWPreviewKind::Claim,S.Name,NAME_None,0,FVector::ZeroVector,false);
        MarkerAt(S.X+2.7f,S.Z+S.Depth*.5f+1.4f,.5f,EBWPreviewKind::Resource,TEXT("wood"),WoodKey,3,FVector::ZeroVector,false);
        MarkerAt(S.X-2.7f,S.Z+S.Depth*.5f+1.4f,.5f,EBWPreviewKind::Resource,TEXT("stone"),StoneKey,3,FVector::ZeroVector,false);
    }
    // All six entrances now have a paired, separate underground preview room.
    // Stable slot spacing keeps the rooms and their return markers isolated.
    for(int32 I=0;I<6;++I)
    {
        const float X=Entrances[I].X,Z=Entrances[I].Y;
        const float RoomX=-55.f+I*22.f,RoomZ=-12.f,Level=-22.f;
        const FColor RoomColor=I%2?Rock:Steel;
        B.Box(RoomX,RoomZ,Level-.16f,16,18,.32f,Concrete);
        B.Box(RoomX,RoomZ,Level+4.5f,16,18,.30f,RoomColor);
        for(float Side:{-1.f,1.f})
        {
            B.Box(RoomX+Side*7.85f,RoomZ,Level+2.2f,.3f,18,4.4f,RoomColor);
            B.Box(RoomX,RoomZ+Side*8.85f,Level+2.2f,16,.3f,4.4f,RoomColor);
            for(float Row:{-4.f,0.f,4.f})
            {
                B.Box(RoomX+Side*5.5f,RoomZ+Row,Level+.55f,1.8f,1.1f,1.1f,Steel);
                B.Box(RoomX+Side*5.5f,RoomZ+Row,Level+1.18f,1.9f,1.2f,.16f,RoomColor);
            }
        }
        // Point lights provide actual local illumination below the landscape.
        UPointLightComponent* Light=NewObject<UPointLightComponent>(Root);
        Root->AddInstanceComponent(Light);Light->SetupAttachment(Scene);
        Light->SetRelativeLocation(B.Pos(RoomX,RoomZ,Level+3.7f));
        Light->SetIntensity(3500.f);Light->SetAttenuationRadius(1600.f);
        Light->SetLightColor(I%2?FLinearColor(.60f,.82f,.52f):FLinearColor(.62f,.82f,1.f));
        Light->SetCastShadows(false);Light->RegisterComponent();
        MarkerAt(X,Z+2.7f,.6f,EBWPreviewKind::Travel,FString(TEXT("Enter "))+PortalNames[I],NAME_None,0,Origin+B.Pos(RoomX,RoomZ+5.f,Level+.05f),true);
        MarkerAt(RoomX,RoomZ+7.f,Level+.55f,EBWPreviewKind::Travel,TEXT("Return to surface"),NAME_None,0,Origin+B.Pos(X,Z+4.0f,.15f),false);
        MarkerAt(RoomX,RoomZ-4.f,Level+.55f,EBWPreviewKind::Resource,TEXT("bands"),BandKey,5,FVector::ZeroVector,false);
    }
    UE_LOG(LogTemp,Display,TEXT("Blackwater native preview: %d Ashwick buildings, %d Blackwater buildings, %d trees, %d pieces"),static_cast<int32>(UE_ARRAY_COUNT(Sites)),static_cast<int32>(UE_ARRAY_COUNT(BlackwaterSites)),TreeCount,B.PieceCount);
}
