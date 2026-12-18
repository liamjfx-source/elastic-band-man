#include "BlackwaterCharacter.h"
#include "Components/CapsuleComponent.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Engine/StaticMeshActor.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"

namespace
{
// Exact browser 40a5704f bwAshwickBuild / bwAshwickUrbanSites coordinates
// and bwUrbanArchitecture levels. The source mesh already includes the
// authored upper-floor rooms, furniture, roof slabs and cellars.
struct FUrbanSite {const TCHAR* Name;float X,Z;int32 Roof;bool Basement;};
constexpr FUrbanSite Sites[]={
    {TEXT("MARKET HALL"),-119,79,1,false},
    {TEXT("ASHWICK SHOP"),-93,80,2,false},
    {TEXT("FIRE STATION"),-93,112,2,true},
    {TEXT("ASHWICK GARAGE"),-119,110,1,false},
    {TEXT("ASHWICK SCHOOL"),-176,35,3,true},
    {TEXT("COUNCIL HOUSE"),-151,35,10,true},
    {TEXT("WEST TERRACE"),-190,35,2,false},
    {TEXT("ELM TERRACE"),-119,35,2,false},
    {TEXT("IVY TERRACE"),-94,35,3,false},
    {TEXT("CLINIC"),-190,58,4,true},
    {TEXT("PHARMACY"),-176,58,2,false},
    {TEXT("SUPERMARKET"),-151,58,1,true},
    {TEXT("BAKERY"),-119,58,1,false},
    {TEXT("POST OFFICE"),-94,58,3,false},
    {TEXT("LIBRARY"),-190,79,3,true},
    {TEXT("BIRCH TERRACE"),-176,79,2,false},
    {TEXT("CROWN PUB"),-151,79,2,true},
    {TEXT("POLICE STATION"),-190,110,4,true},
    {TEXT("WAREHOUSE"),-176,110,1,true},
    {TEXT("REPAIR YARD"),-151,110,1,false},
    {TEXT("NORTH TERRACE"),-176,130,3,false},
    {TEXT("ASHWICK FLATS"),-151,130,14,true},
};
float FloorZ(int32 Level){return Level<0?-325.f:Level==0?0.f:334.f+(Level-1)*320.f;}
FVector Landing(const FUrbanSite& Site,int32 Level)
{
    return FVector((Site.Z+1.6f-97.f)*100.f,(Site.X+134.f)*100.f,FloorZ(Level));
}
FString FloorName(const FUrbanSite& Site,int32 Level)
{
    if(Level<0)return TEXT("BASEMENT");
    if(Level==0)return TEXT("GROUND");
    if(Level==Site.Roof)return TEXT("ROOF");
    return FString::Printf(TEXT("FLOOR %d"),Level);
}
const FUrbanSite* FindSite(const ABlackwaterCharacter* Player,int32& Level)
{
    if(!Player->GetWorld()||!Player->GetWorld()->GetMapName().Contains(TEXT("NativeLooks_world")))return nullptr;
    const FVector Feet=Player->GetActorLocation()-FVector(0,0,Player->GetCapsuleComponent()->GetScaledCapsuleHalfHeight());
    for(const auto& Site:Sites)
    {
        if(FVector::Dist2D(Feet,Landing(Site,0))>230.f)continue;
        for(int32 K=Site.Basement?-1:0;K<=Site.Roof;++K)
            if(FMath::Abs(Feet.Z-FloorZ(K))<42.f){Level=K;return &Site;}
    }
    return nullptr;
}
}
FString ABlackwaterCharacter::UrbanLiftPrompt() const
{
    if(IsDefeated()||IsGripping()||!GetCharacterMovement()->IsMovingOnGround())return FString();
    int32 Level=0;const auto* Site=FindSite(this,Level);
    if(!Site)return FString();
    return FString::Printf(TEXT("%s | %s | PgUp / PgDn: lift"),Site->Name,*FloorName(*Site,Level));
}
void ABlackwaterCharacter::UrbanFloorUp(){TravelUrbanFloor(1);}
void ABlackwaterCharacter::UrbanFloorDown(){TravelUrbanFloor(-1);}
void ABlackwaterCharacter::TravelUrbanFloor(int32 Direction)
{
    if(IsDefeated()||IsGripping()||StretchStarted>=0.f||!GetCharacterMovement()->IsMovingOnGround())return;
    int32 Level=0;const auto* Site=FindSite(this,Level);
    if(!Site){NotifySurvival(TEXT("Find a building's lift landing, inside near its front"));return;}
    const int32 Next=Level+(Direction>0?1:-1);
    if(Next< (Site->Basement?-1:0)||Next>Site->Roof)
    {NotifySurvival(TEXT("No further floor"));return;}
    const auto* Capsule=GetCapsuleComponent();
    const float Half=Capsule->GetScaledCapsuleHalfHeight();
    const auto Shape=FCollisionShape::MakeCapsule(Capsule->GetScaledCapsuleRadius(),Half);
    FCollisionQueryParams Query;Query.AddIgnoredActor(this);
    // Trace only near the requested floor. Require actual support and an
    // unobstructed standing capsule; don't teleport into a roof or void.
    for(const FVector2D& Offset:TArray<FVector2D>{{0,0},{-65,0},{65,0},{0,-65},{0,65}})
    {
        const FVector XY=Landing(*Site,Next)+FVector(Offset.X,Offset.Y,0);
        FHitResult Ground;
        if(!GetWorld()->LineTraceSingleByChannel(Ground,XY+FVector(0,0,35),XY-FVector(0,0,30),ECC_Visibility,Query))continue;
        if(Ground.ImpactNormal.Z<.7f||FMath::Abs(Ground.ImpactPoint.Z-XY.Z)>28.f)continue;
        const FVector Stand=Ground.ImpactPoint+FVector(0,0,Half+5.f);
        if(GetWorld()->OverlapBlockingTestByChannel(Stand,FQuat::Identity,ECC_Pawn,Shape,Query))continue;
        if(TeleportTo(Stand,GetActorRotation(),false,false))
        {
            GetCharacterMovement()->StopMovementImmediately();
            GetCharacterMovement()->SetMovementMode(MOVE_Walking);
            ConsumeMovementInputVector();StretchStarted=-1.f;
            NotifySurvival(FString::Printf(TEXT("%s | %s"),Site->Name,*FloorName(*Site,Next)));
            return;
        }
    }
    NotifySurvival(TEXT("Lift exit blocked or floor collision missing"));
}
