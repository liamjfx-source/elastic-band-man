#pragma once
#include "BlackwaterEconomy.h"
struct FBWIndustryRecipe
{
    FName Id,Station;
    const TCHAR* Label;
    BWEconomy::FStock Cost,Output;
    bool bTool;
};
inline const TArray<FBWIndustryRecipe>& BWIndustryRecipes()
{
    static const TArray<FBWIndustryRecipe> Rows={
        {FName(TEXT("steel")),FName(TEXT("furnace")),TEXT("Refine steel x 2"),{{FName(TEXT("metal")),2},{FName(TEXT("wood")),1}},{{FName(TEXT("steel")),2}},false},
        {FName(TEXT("steel_axe")),FName(TEXT("workbench")),TEXT("Steel axe"),{{FName(TEXT("steel")),2},{FName(TEXT("wood")),1}},{},true},
        {FName(TEXT("steel_pickaxe")),FName(TEXT("workbench")),TEXT("Steel pickaxe"),{{FName(TEXT("steel")),2},{FName(TEXT("wood")),1}},{},true},
        {FName(TEXT("parts")),FName(TEXT("workbench")),TEXT("Salvage parts x 3"),{{FName(TEXT("metal")),1}},{{FName(TEXT("parts")),3}},false},
        {FName(TEXT("steel_shovel")),FName(TEXT("workbench")),TEXT("Steel shovel"),{{FName(TEXT("steel")),2},{FName(TEXT("wood")),1}},{},true},
        {FName(TEXT("rope")),FName(TEXT("workbench")),TEXT("Braid rope x 2"),{{FName(TEXT("wood")),1}},{{FName(TEXT("rope")),2}},false},
        {FName(TEXT("fuel")),FName(TEXT("workbench")),TEXT("Press fuel x 2"),{{FName(TEXT("wood")),2}},{{FName(TEXT("fuel")),2}},false},
        {FName(TEXT("cable")),FName(TEXT("workbench")),TEXT("Electrical cable x 2"),{{FName(TEXT("metal")),1},{FName(TEXT("rope")),1}},{{FName(TEXT("cable")),2}},false},
    };
    return Rows;
}
inline const FBWIndustryRecipe* BWIndustryRecipe(FName Id)
{
    for(const auto& Row:BWIndustryRecipes())if(Row.Id==Id)return &Row;
    return nullptr;
}
inline bool BWIndustryBalance(BWEconomy::FStock& Balance,const TMap<FName,int32>& Counts)
{
    for(const auto& P:Counts)
    {
        const auto* Recipe=BWIndustryRecipe(P.Key);
        if(!Recipe||P.Value<=0||P.Value>(Recipe->bTool?1:10000))return false;
        for(const auto& Cost:Recipe->Cost)Balance.FindOrAdd(Cost.Key)-=Cost.Value*P.Value;
        for(const auto& Output:Recipe->Output)Balance.FindOrAdd(Output.Key)+=Output.Value*P.Value;
    }
    return true;
}
