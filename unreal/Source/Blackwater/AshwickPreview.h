#pragma once
#include "CoreMinimal.h"
class UWorld;
// Temporary native runtime scene, separate from browser and future authored maps.
void BlackwaterSpawnAshwickPreview(UWorld* World,const FVector& Origin,bool bImportedSurface=false);
