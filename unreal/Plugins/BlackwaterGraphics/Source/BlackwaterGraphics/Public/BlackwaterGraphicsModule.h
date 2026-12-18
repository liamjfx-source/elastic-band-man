#pragma once

#include "CoreMinimal.h"
#include "Modules/ModuleManager.h"

class FBlackwaterGraphicsModule : public IModuleInterface
{
public:
    virtual void StartupModule() override;
    virtual void ShutdownModule() override;

    /** Absolute path to plugin Shaders/ for custom HLSL mapping. */
    static FString GetShaderDirectory();
};
