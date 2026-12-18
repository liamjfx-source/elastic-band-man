#include "AshwickPreview.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SceneComponent.h"
#include "Components/TextRenderComponent.h"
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
    void Box(float X,float Z,float H,float W,float D,float Height,FColor Color,bool Solid=true)
    {
        if(W<=0 || D<=0 || Height<=0) return;
        const uint64 Key=(uint64(Color.DWColor())<<1) | uint64(Solid);
        UInstancedStaticMeshComponent*& Batch=Batches.FindOrAdd(Key);
        if(!Batch)
        {
            Batch=NewObject<UInstancedStaticMeshComponent>(Root);
            Root->AddInstanceComponent(Batch);
            Batch->SetupAttachment(Root->GetRootComponent());
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetStaticMesh(Cube);
            Batch->SetCollisionProfileName(Solid?FName(TEXT("BlockAll")):FName(TEXT("NoCollision")));
            // Do not inherit the checker/default material from the engine cube.
            if(UMaterialInterface* Base=PaletteMaterial?PaletteMaterial:Cube->GetMaterial(0))
            {
                if(UMaterialInstanceDynamic* Mat=UMaterialInstanceDynamic::Create(Base,Batch))
                {
                    Mat->SetVectorParameterValue(TEXT("Color"),FLinearColor(Color));
                    Batch->SetMaterial(0,Mat);
                }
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
        Box(X,Z,.77f,W,D,.12f,C);
        for(float A:{-1.f,1.f}) for(float B:{-1.f,1.f}) Box(X+A*(W*.5f-.09f),Z+B*(D*.5f-.09f),.36f,.10f,.10f,.72f,Steel);
    }
    void Rack(float X,float Z,float W,float D,FColor Frame)
    {
        for(int32 I=0;I<4;++I)
        {
            Box(X,Z,.22f+I*.45f,W,D,.09f,Frame);
            for(int32 J=0;J<3;++J) Box(X+(J-1)*W*.27f,Z,.39f+I*.45f,W*.21f,D*.72f,.24f,J%2?Cream:Wood,false);
        }
        for(float A:{-1.f,1.f}) for(float B:{-1.f,1.f}) Box(X+A*W*.46f,Z+B*D*.43f,.88f,.10f,.10f,1.76f,Frame);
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
        Box(X,Z,.04f,W,D,.08f,Concrete);
        for(int32 K=0;K<S.Floors;++K)
        {
            const float H=K*Floor;
            const float Inset=(S.Look==ELook::Tower && K>=9)?.55f:(S.Look==ELook::Office && K>=7)?.45f:0.f;
            const float A=Half-Inset,B=D*.5f-Inset;
            if(K>0) Box(X,Z,H-.12f,2*A,2*B,.24f,Concrete);
            for(float Side:{-1.f,1.f}) Box(X+Side*(A-.12f),Z,H+1.55f,.24f,2*B,3.1f,S.Wall);
            Box(X,Z-B+.12f,H+1.55f,2*A,.24f,3.1f,S.Wall);
            const float Door=K==0?(S.Look==ELook::Fire || S.Look==ELook::Market?3.3f:2.3f):0.f;
            if(Door>0)
            {
                const float Span=(2*A-Door)*.5f;
                for(float Side:{-1.f,1.f}) Box(X+Side*(Door*.5f+Span*.5f),Z+B-.12f,H+1.55f,Span,.24f,3.1f,S.Wall);
                Box(X,Z+B-.12f,H+2.95f,Door,.24f,.30f,S.Wall);
            }
            else Box(X,Z+B-.12f,H+1.55f,2*A,.24f,3.1f,S.Wall);
            const bool Ribbon=S.Look==ELook::Office || S.Look==ELook::Tower;
            const int32 Windows=FMath::Max(2,FMath::FloorToInt(2*A/(Ribbon?1.5f:2.f)));
            for(int32 I=0;I<Windows;++I)
            {
                const float WX=X-A+(I+.5f)*2*A/Windows;
                if(K==0 && FMath::Abs(WX-X)<Door*.5f+.75f)continue;
                Box(WX,Z+B+.015f,H+1.64f,Ribbon?2*A/Windows-.13f:1.25f,.045f,1.3f,Glass,false);
                Box(WX,Z+B+.06f,H+.95f,1.45f,.14f,.10f,Cream,false);
                Box(WX,Z+B+.05f,H+2.29f,1.45f,.13f,.10f,Cream,false);
                if(S.Look==ELook::Civic)for(float Side:{-1.f,1.f})Box(WX+Side*.66f,Z+B+.05f,H+1.64f,.10f,.13f,1.30f,Cream,false);
                if(S.Look==ELook::Home && (I+K)%3==0) for(float Row:{1.36f,1.85f})Box(WX,Z+B+.09f,H+Row,1.28f,.10f,.13f,Wood,false);
                if(S.Look==ELook::Home)Box(WX,Z+B+.06f,H+1.60f,.055f,.09f,1.3f,Cream,false);
                if(S.Look==ELook::Tower && K>0 && I%2==0)
                {
                    Box(WX,Z+B+.48f,H+.08f,1.42f,.95f,.16f,Concrete,false);
                    Box(WX,Z+B+.88f,H+.56f,1.42f,.09f,.82f,Steel,false);
                }
            }
            // Side and rear elevations are no longer blank walls.
            const int32 SideWindows=FMath::Max(2,FMath::FloorToInt(2*B/2.f));
            for(float Side:{-1.f,1.f})
            {
                for(int32 I=0;I<SideWindows;++I)
                {
                    const float WZ=Z-B+(I+.5f)*2*B/SideWindows;
                    Box(X+Side*(A+.018f),WZ,H+1.64f,.045f,Ribbon?1.65f:1.14f,1.27f,Glass,false);
                    Box(X+Side*(A+.055f),WZ,H+.95f,.14f,1.32f,.10f,Cream,false);
                }
                Box(X+Side*(A+.02f),Z,H+3.06f,.14f,2*B,.18f,Concrete,false);
            }
            for(int32 I=0;I<Windows;++I)
            {
                const float WX=X-A+(I+.5f)*2*A/Windows;
                Box(WX,Z-B-.025f,H+1.64f,1.25f,.045f,1.27f,Glass,false);
            }
            Box(X,Z+B+.03f,H+3.06f,2*A,.14f,.18f,Concrete,false);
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
                        for(float Side:{-1.f,1.f})Box(X+Side*(Door*.5f+Span*.5f),Z+B+.004f,Y,Span,.01f,.022f,Mortar,false);
                    }
                    else Box(X,Z+B+.004f,Y,2*A,.01f,.022f,Mortar,false);
                }
            }
        }
        const float Roof=S.Floors*Floor;
        const float RInset=S.Look==ELook::Tower?.55f:S.Look==ELook::Office?.45f:0.f;
        Box(X,Z,Roof-.10f,W-2*RInset,D-2*RInset,.20f,Concrete);
        if(S.Look==ELook::Home) for(float Side:{-1.f,1.f}) Box(X+Side*(Half-1),Z-1,Roof+.65f,.65f,.78f,1.3f,S.Wall);
        if(S.Look==ELook::Tower || S.Look==ELook::Office)
        {
            Box(X-1,Z-1,Roof+.75f,2.2f,2.0f,1.5f,Steel);
            Box(X+1.2f,Z-1,Roof+2.f,.12f,.12f,4.f,Steel,false);
        }
        if(S.Look==ELook::Industrial || S.Look==ELook::Market) for(float Side:{-1.f,1.f}) Box(X+Side*W*.24f,Z-1,Roof+.40f,1.4f,2.1f,.80f,Steel);
        const float BoardW=W*.91f,SignH=Roof>3.3f?3.40f:2.86f;
        Box(X,Front+.18f,SignH,BoardW,.24f,.90f,S.Sign,false);
        Text(S.Name,X,Front+.32f,SignH,FMath::Min(.72f,BoardW/(FMath::Max(1,FCString::Strlen(S.Name))*.63f)),White);
        if(S.Look==ELook::Shop || S.Look==ELook::Pub || S.Look==ELook::Market)
        {
            for(int32 I=0;I<12;++I)Box(X-W*.45f+(I+.5f)*W*.9f/12,Front+.55f,2.52f,W*.9f/12-.01f,1.05f,.15f,I%2?Cream:S.Sign,false);
        }
        if(FString(S.Name)==TEXT("PHARMACY"))
        {
            Box(X+Half-.6f,Front+.35f,4.35f,1.1f,.22f,.33f,FColor(30,240,98),false);
            Box(X+Half-.6f,Front+.35f,4.35f,.33f,.22f,1.1f,FColor(30,240,98),false);
        }
        if(S.Look==ELook::Fire) for(float Side:{-1.f,1.f})Box(X+Side*(Half-1.0f),Front+.03f,1.5f,1.4f,.16f,2.75f,S.Sign,false);
        if(S.Look==ELook::Civic)for(float Side:{-1.f,1.f})Box(X+Side*(Half-.35f),Front+.12f,1.52f,.3f,.42f,3.04f,Cream,false);
        // Dedicated street-facing identity features; avoid blocking the central entry.
        const FString Name(S.Name);
        if(Name==TEXT("CROWN PUB"))
        {
            Box(X+Half-.7f,Front+.65f,3.12f,.12f,1.2f,.10f,Steel,false);
            Box(X+Half-.7f,Front+1.08f,2.78f,.18f,.72f,.68f,S.Sign,false);
            for(float Side:{-1.f,1.f})Box(X+Side*1.65f,Front+.20f,2.30f,.25f,.28f,.44f,FColor(239,176,75),false);
        }
        if(Name==TEXT("SUPERMARKET") || Name==TEXT("ASHWICK SHOP"))
        {
            for(float Side:{-1.f,1.f})
            {
                const float WX=X+Side*(W*.30f);
                Box(WX,Front+.06f,1.48f,W*.26f,.10f,2.0f,Glass,false);
                for(float Mullion:{-1.f,0.f,1.f})Box(WX+Mullion*W*.115f,Front+.13f,1.48f,.06f,.10f,2.06f,Steel,false);
            }
        }
        if(Name==TEXT("POLICE STATION"))for(float Side:{-1.f,1.f})
            Box(X+Side*1.75f,Front+.22f,2.45f,.36f,.38f,.27f,FColor(38,95,230),false);
        if(Name==TEXT("CLINIC"))
        {
            Box(X+Half-.8f,Front+.30f,4.24f,1.0f,.12f,.32f,FColor(202,30,30),false);
            Box(X+Half-.8f,Front+.30f,4.24f,.32f,.12f,1.0f,FColor(202,30,30),false);
        }
        if(S.Look==ELook::Industrial || S.Look==ELook::Fire)
        {
            for(float Side:{-1.f,1.f})for(int32 Row=0;Row<9;++Row)
                Box(X+Side*(Half-1.0f),Front+.135f,.28f+Row*.28f,1.42f,.055f,.045f,Steel,false);
        }
        if(S.Look==ELook::Home)
        {
            // Different porch and chimney arrangements break up the shared shell.
            const float RoofSpan=W*.86f;
            for(int32 Step=0;Step<4;++Step)
            {
                const float Width=RoofSpan*(1.f-Step*.21f);
                Box(X,Z,Roof+.10f+Step*.22f,Width,D+.28f,.24f,FColor(73,67,61),false);
            }
            Box(X,Front+.48f,2.58f,2.75f,1.15f,.18f,S.Sign,false);
        }
        Interior(S);
    }
};
}
void BlackwaterSpawnAshwickPreview(UWorld* World,const FVector& Origin)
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
    B.Box(-134,76.5f,-.15f,134,123,.30f,Concrete);
    for(float Z:{48.f,68.f,89.f,97.f,119.f,136.f})
    {
        B.Box(-134,Z,.035f,132,4.8f,.07f,Asphalt);
        for(float Side:{-1.f,1.f}) B.Box(-134,Z+Side*3.0f,.08f,132,1.15f,.10f,Concrete);
        for(float X=-197;X<-70;X+=5) B.Box(X,Z,.079f,2.0f,.10f,.008f,Cream,false);
    }
    for(float X:{-163.f,-134.f})
    {
        B.Box(X,76.5f,.036f,4.6f,121,.07f,Asphalt);
        for(float Z=19;Z<136;Z+=5) B.Box(X,Z,.080f,.10f,2.0f,.008f,Cream,false);
    }
    for(const FSite& S:Sites)B.Building(S);
    for(float X:{-138.f,-167.f})for(float Z:{30.f,54.f,74.f,104.f,126.f})
    {
        B.Box(X,Z,1.75f,.16f,.16f,3.5f,Steel);
        B.Box(X+.28f,Z,3.55f,.75f,.25f,.18f,Steel);
        B.Box(X+.48f,Z,3.44f,.26f,.25f,.07f,Cream,false);
    }
    for(float X:{-183.f,-112.f,-105.f}) 
    {
        B.Box(X,105,.48f,1.8f,4.1f,.66f,FColor(92,64,50));
        B.Box(X,105-.25f,1.04f,1.5f,2.0f,.52f,Glass);
        for(float A:{-1.f,1.f})for(float D:{-1.f,1.f}) B.Box(X+A*.90f,105+D*1.35f,.26f,.20f,.55f,.52f,Steel);
    }
    B.Box(-134,100.1f,1.6f,5.3f,.18f,1.0f,FColor(26,55,59),false);
    B.Text(TEXT("ASHWICK"),-134,100.21f,1.6f,.68f,White);
    UE_LOG(LogTemp,Display,TEXT("Ashwick preview: %d buildings, %d instanced pieces"),static_cast<int32>(UE_ARRAY_COUNT(Sites)),B.PieceCount);
}
