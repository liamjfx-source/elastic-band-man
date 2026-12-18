#include "BlackwaterGraphicsModule.h"
#include "Interfaces/IPluginManager.h"
#include "Misc/Paths.h"
#include "ShaderCore.h"

#define LOCTEXT_NAMESPACE "FBlackwaterGraphicsModule"

void FBlackwaterGraphicsModule::StartupModule()
{
    const FString ShaderDir = GetShaderDirectory();
    if (FPaths::DirectoryExists(ShaderDir))
    {
        AddShaderSourceDirectoryMapping(TEXT("/Plugin/BlackwaterGraphics"), ShaderDir);
        UE_LOG(LogTemp, Display, TEXT("BlackwaterGraphics: mapped shaders at %s"), *ShaderDir);
    }
    else
    {
        UE_LOG(LogTemp, Warning, TEXT("BlackwaterGraphics: shader directory missing (%s)"), *ShaderDir);
    }
}

void FBlackwaterGraphicsModule::ShutdownModule()
{
}

FString FBlackwaterGraphicsModule::GetShaderDirectory()
{
    const TSharedPtr<IPlugin> Plugin = IPluginManager::Get().FindPlugin(TEXT("BlackwaterGraphics"));
    if (!Plugin.IsValid())
    {
        return FPaths::Combine(FPaths::ProjectPluginsDir(), TEXT("BlackwaterGraphics/Shaders"));
    }
    return FPaths::Combine(Plugin->GetBaseDir(), TEXT("Shaders"));
}

#undef LOCTEXT_NAMESPACE

IMPLEMENT_MODULE(FBlackwaterGraphicsModule, BlackwaterGraphics)
