#include "BlackwaterCharacter.h"
#include "BlackwaterBuildPiece.h"
#include "BlackwaterIndustryRecipes.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"

bool ABlackwaterCharacter::HasStationNearby(FName Kind) const
{
    if(!IsAtBase()||!GetWorld())return false;
    for(const auto& Piece:BuiltPieces)
    {
        if(!IsValid(Piece)||Piece->Record.Kind!=Kind||
           FVector::Dist2D(GetActorLocation(),Piece->GetActorLocation())>500.f||
           FMath::Abs(GetActorLocation().Z-Piece->GetActorLocation().Z)>200.f)continue;
        FCollisionQueryParams Query;Query.AddIgnoredActor(this);Query.AddIgnoredActor(Piece.Get());
        if(!GetWorld()->LineTraceTestByChannel(GetActorLocation(),Piece->GetActorLocation()+FVector(0,0,70),ECC_Visibility,Query))return true;
    }
    return false;
}
int32 ABlackwaterCharacter::ToolTier(FName Gear) const
{
    if(Gear==FName(TEXT("axe")))return IndustryCounts.FindRef(FName(TEXT("steel_axe")))>0?3:HasStarterTool(FName(TEXT("stone_axe")))?2:1;
    if(Gear==FName(TEXT("pickaxe")))return IndustryCounts.FindRef(FName(TEXT("steel_pickaxe")))>0?3:HasStarterTool(FName(TEXT("stone_pickaxe")))?2:1;
    if(Gear==FName(TEXT("shovel")))return IndustryCounts.FindRef(FName(TEXT("steel_shovel")))>0?3:HasStarterTool(FName(TEXT("shovel")))?2:1;
    if(Gear==FName(TEXT("hammer")))return HasHammer()?2:1;
    return 1;
}
FString ABlackwaterCharacter::IndustrySelection() const
{
    const auto& R=BWIndustryRecipes()[IndustryIndex];
    FString Cost;
    for(const auto& P:R.Cost)Cost+=FString::Printf(TEXT(" %d %s"),P.Value,*P.Key.ToString());
    return FString::Printf(TEXT("%s |%s | %s"),R.Label,*Cost,*R.Station.ToString());
}
void ABlackwaterCharacter::CycleIndustry()
{
    IndustryIndex=(IndustryIndex+1)%BWIndustryRecipes().Num();
    NotifySurvival(IndustrySelection());
}
void ABlackwaterCharacter::CraftSelectedIndustry(){CraftIndustry(BWIndustryRecipes()[IndustryIndex].Id);}
void ABlackwaterCharacter::CraftIndustry(FName RecipeId)
{
    if(IsDefeated()||IsGripping()||!GetCharacterMovement()->IsMovingOnGround())return;
    const auto* R=BWIndustryRecipe(RecipeId);
    if(!R)return;
    const int32 Count=IndustryCounts.FindRef(RecipeId);
    if(Count>=(R->bTool?1:10000)){NotifySurvival(TEXT("Recipe already completed or limit reached"));return;}
    if(!HasStationNearby(R->Station)){NotifySurvival(FString(TEXT("Move within 5 m of your "))+R->Station.ToString());return;}
    if(!BWEconomy::Pay(Resources,BaseStock,R->Cost,true)){NotifySurvival(TEXT("Not enough materials"));return;}
    for(const auto& P:R->Output)Resources.FindOrAdd(P.Key)+=P.Value;
    ++IndustryCounts.FindOrAdd(RecipeId);
    NotifySurvival(FString::Printf(TEXT("Crafted %s"),R->Label));
}
