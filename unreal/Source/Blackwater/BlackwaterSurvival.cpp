#include "BlackwaterCharacter.h"
#include "BlackwaterPreviewGameplay.h"
#include "BlackwaterSurvivalActors.h"
#include "EngineUtils.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "Kismet/GameplayStatics.h"
#include "Components/CapsuleComponent.h"
#include "Camera/CameraComponent.h"

int32 ABlackwaterCharacter::GrowthStage() const
{
    const int32 Bands=ResourceCount(FName(TEXT("bands")));
    return Bands>=15?3:Bands>=8?2:Bands>=3?1:0;
}
FString ABlackwaterCharacter::GrowthName() const
{
    static const TCHAR* Names[]={TEXT("Loose"),TEXT("Woven"),TEXT("Coiled"),TEXT("Overbound")};
    return Names[GrowthStage()];
}
float ABlackwaterCharacter::ElasticReach() const
{
    static constexpr float Reach[]={1000.f,1700.f,2700.f,4200.f};
    return Reach[GrowthStage()]*(.48f+.52f*Integrity/100.f);
}
void ABlackwaterCharacter::TickSurvival(float DeltaSeconds)
{
    if(IsDefeated()||!GetWorld())return;
    PickupScanDelay-=DeltaSeconds;
    if(PickupScanDelay>0)return;
    PickupScanDelay=.10f;
    for(TActorIterator<ABWPreviewInteractable> It(GetWorld());It;++It)
    {
        auto* Item=*It;
        if(!IsValid(Item)||Item->bConsumed||Item->Kind!=EBWPreviewKind::Resource||Item->Resource!=FName(TEXT("bands")))continue;
        if(FVector::DistSquared(Item->GetActorLocation(),GetActorLocation())>130.f*130.f)continue;
        FCollisionQueryParams Query;Query.AddIgnoredActor(this);Query.AddIgnoredActor(Item);
        if(GetWorld()->LineTraceTestByChannel(GetActorLocation(),Item->GetActorLocation(),ECC_Visibility,Query))continue;
        CollectPreviewResource(Item);
    }
}
void ABlackwaterCharacter::CollectPreviewResource(ABWPreviewInteractable* Item)
{
    if(IsDefeated()||!IsValid(Item)||Item->bConsumed||Item->Kind!=EBWPreviewKind::Resource||Item->Amount<=0)return;
    const int32 Before=GrowthStage();
    Item->SetConsumed(true);
    Resources.FindOrAdd(Item->Resource)+=Item->Amount;
    ++CollectedPiles;
    if(Item->Resource==FName(TEXT("bands")))
    {
        Integrity=FMath::Min(100.f,Integrity+22.f*Item->Amount);
        NotifySurvival(GrowthStage()>Before?GrowthName()+TEXT(" - growth unlocked"):TEXT("Elastic integrity restored"));
    }
    else NotifySurvival(FString::Printf(TEXT("Collected %d %s"),Item->Amount,*Item->Label));
}
float ABlackwaterCharacter::TakeDamage(float DamageAmount,const FDamageEvent& Event,AController* InstigatorController,AActor* Causer)
{
    if(IsDefeated()||!FMath::IsFinite(DamageAmount)||DamageAmount<=0)return 0;
    const float Applied=FMath::Min(Integrity,DamageAmount);
    Integrity-=Applied;
    if(IsDefeated())
    {
        if(IsGripping())ReleaseGrip();
        StretchStarted=-1.f;StopJumping();GetCharacterMovement()->StopMovementImmediately();
        GetCharacterMovement()->DisableMovement();
        NotifySurvival(TEXT("Containment failed - L reload saved progress"));
    }
    return Applied;
}
void ABlackwaterCharacter::ApplyChemicalDamage(float Amount)
{
    if(IsDefeated()||Amount<=0)return;
    const bool bNotify=GetWorld()&&GetWorld()->GetTimeSeconds()>=NextHazardNotice;
    if(bNotify){NextHazardNotice=GetWorld()->GetTimeSeconds()+2.f;NotifySurvival(TEXT("OZ-13 - leave the chemical pool"));}
    UGameplayStatics::ApplyDamage(this,Amount,nullptr,nullptr,nullptr);
}
void ABlackwaterCharacter::ElasticLash()
{
    if(IsDefeated()||IsGripping()||StretchStarted>=0.f||!GetWorld()||!FollowCamera)return;
    const float Now=GetWorld()->GetTimeSeconds();
    if(Now<NextLash)return;
    NextLash=Now+.55f;
    const FVector Start=FollowCamera->GetComponentLocation();
    FCollisionQueryParams Query;Query.AddIgnoredActor(this);
    FHitResult Hit;
    const FVector End=Start+FollowCamera->GetForwardVector()*(FVector::Dist(Start,GetActorLocation())+ElasticReach());
    if(!GetWorld()->LineTraceSingleByChannel(Hit,Start,End,ECC_Visibility,Query)||
       !Cast<ABWCombatTarget>(Hit.GetActor())||FVector::Dist(GetActorLocation(),Hit.ImpactPoint)>ElasticReach())
    {NotifySurvival(TEXT("Elastic lash - no target"));return;}
    FCollisionQueryParams BodyQuery;BodyQuery.AddIgnoredActor(this);BodyQuery.AddIgnoredActor(Hit.GetActor());
    if(GetWorld()->LineTraceTestByChannel(GetActorLocation(),Hit.ImpactPoint,ECC_Visibility,BodyQuery))
    {NotifySurvival(TEXT("Target obstructed"));return;}
    static constexpr float Bonus[]={0,8,17,30};
    const float Damage=28.f+3.f+Bonus[GrowthStage()]; // browser formula, baseline tool tier 1
    const float Applied=UGameplayStatics::ApplyDamage(Hit.GetActor(),Damage,Controller,this,nullptr);
    NotifySurvival(FString::Printf(TEXT("Elastic lash - %.0f damage"),Applied));
}
