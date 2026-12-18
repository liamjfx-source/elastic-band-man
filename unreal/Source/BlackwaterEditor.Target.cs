using UnrealBuildTool;
using System.Collections.Generic;
public class BlackwaterEditorTarget : TargetRules
{
    public BlackwaterEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("Blackwater");
    }
}
