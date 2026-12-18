#include "BlackwaterEconomy.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Misc/AutomationTest.h"
IMPLEMENT_SIMPLE_AUTOMATION_TEST(FBWStockTest,"Blackwater.Gameplay.StorageAndPayment",EAutomationTestFlags::EditorContext|EAutomationTestFlags::EngineFilter)
bool FBWStockTest::RunTest(const FString& Parameters)
{
    const FName Wood(TEXT("wood")),Stone(TEXT("stone")),Bands(TEXT("bands"));
    BWEconomy::FStock Bag,Base,Cost;
    Bag.Add(Wood,2);Bag.Add(Bands,5);Base.Add(Wood,4);Cost.Add(Wood,3);Cost.Add(Stone,1);
    TestFalse(TEXT("Unaffordable mixed cost is atomic"),BWEconomy::Pay(Bag,Base,Cost,true));
    TestEqual(TEXT("Bag unchanged"),Bag.FindRef(Wood),2);
    TestEqual(TEXT("Base unchanged"),Base.FindRef(Wood),4);
    Base.Add(Stone,1);
    TestFalse(TEXT("Cannot spend remote stock"),BWEconomy::Pay(Bag,Base,Cost,false));
    TestTrue(TEXT("Spend from base"),BWEconomy::Pay(Bag,Base,Cost,true));
    TestEqual(TEXT("Bag first"),Bag.FindRef(Wood),0);
    TestEqual(TEXT("Base remainder"),Base.FindRef(Wood),3);
    BWEconomy::Transfer(Base,Bag);
    TestEqual(TEXT("Withdraw stock"),Bag.FindRef(Wood),3);
    BWEconomy::Transfer(Bag,Base);BWEconomy::Transfer(Bag,Base);
    TestEqual(TEXT("Deposit idempotent"),Base.FindRef(Wood),3);
    TestEqual(TEXT("Bands stay carried"),Bag.FindRef(Bands),5);
    TestEqual(TEXT("No bands in stock"),Base.FindRef(Bands),0);
    return true;
}
#endif
