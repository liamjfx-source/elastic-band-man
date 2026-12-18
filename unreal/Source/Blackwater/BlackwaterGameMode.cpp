#include "BlackwaterGameMode.h"
#include "BlackwaterCharacter.h"
ABlackwaterGameMode::ABlackwaterGameMode()
{
    DefaultPawnClass = ABlackwaterCharacter::StaticClass();
}
