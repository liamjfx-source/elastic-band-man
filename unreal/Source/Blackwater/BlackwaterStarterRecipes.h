#pragma once
#include "CoreMinimal.h"

// Generated from progression/story.js at 40a5704f87b0580be3f73e978b5c2a1d4aa1cf13.
struct FBWStarterRecipe { const TCHAR* Id; const TCHAR* Label; int32 Wood; int32 Stone; };
static constexpr FBWStarterRecipe BWStarterRecipes[] = {
    { TEXT("stone_axe"), TEXT("Stone axe"), 1, 2 },
    { TEXT("stone_pickaxe"), TEXT("Stone pickaxe"), 1, 2 },
    { TEXT("hammer"), TEXT("Stone hammer"), 1, 1 },
    { TEXT("shovel"), TEXT("Stone shovel"), 1, 1 },
};
