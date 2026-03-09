export const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" xmlns:dmndi="https://www.omg.org/spec/DMN/20191111/DMNDI/" xmlns:dc="http://www.omg.org/spec/DMN/20180521/DC/" id="Def1" name="DRD" namespace="http://camunda.org/schema/1.0/dmn">
  <decision id="Decision_pkg" name="Package">
    <informationRequirement id="req_1"><requiredInput href="#ID_ct"/></informationRequirement>
    <informationRequirement id="req_2"><requiredInput href="#ID_rt"/></informationRequirement>
    <informationRequirement id="req_3"><requiredInput href="#ID_cs"/></informationRequirement>
    <decisionTable id="dt_pkg" hitPolicy="FIRST">
      <input id="i_ct" label="Client Type"><inputExpression id="ie_ct" typeRef="string"><text>clientType</text></inputExpression></input>
      <input id="i_rt" label="Role Type"><inputExpression id="ie_rt" typeRef="string"><text>roleType</text></inputExpression></input>
      <input id="i_cs" label="Client Status"><inputExpression id="ie_cs" typeRef="string"><text>clientStatus</text></inputExpression></input>
      <output id="o_pkg" label="Package" name="package" typeRef="string"/>
      <rule id="r1"><inputEntry id="ri1"><text></text></inputEntry><inputEntry id="ri2"><text>&quot;JAH&quot;,&quot;IND&quot;</text></inputEntry><inputEntry id="ri3"><text></text></inputEntry><outputEntry id="ro1"><text>&quot;FullConnect&quot;</text></outputEntry></rule>
      <rule id="r2"><inputEntry id="ri4"><text>&quot;JNT&quot;</text></inputEntry><inputEntry id="ri5"><text>&quot;JAH&quot;,&quot;JNT&quot;</text></inputEntry><inputEntry id="ri6"><text></text></inputEntry><outputEntry id="ro2"><text>&quot;Full&quot;</text></outputEntry></rule>
      <rule id="r3"><inputEntry id="ri7"><text>&quot;IND&quot;,&quot;JNT&quot;</text></inputEntry><inputEntry id="ri8"><text>&quot;POAG&quot;,&quot;POAE&quot;</text></inputEntry><inputEntry id="ri9"><text></text></inputEntry><outputEntry id="ro3"><text>&quot;Standard&quot;</text></outputEntry></rule>
      <rule id="r4"><inputEntry id="ri10"><text>&quot;SELF&quot;</text></inputEntry><inputEntry id="ri11"><text>&quot;SELF&quot;</text></inputEntry><inputEntry id="ri12"><text>&quot;None&quot;</text></inputEntry><outputEntry id="ro4"><text>&quot;Light&quot;</text></outputEntry></rule>
    </decisionTable>
  </decision>
  <decision id="Decision_ap" name="AppPackage">
    <informationRequirement id="req_ap1"><requiredDecision href="#Decision_pkg"/></informationRequirement>
    <informationRequirement id="req_ap2"><requiredInput href="#ID_pt"/></informationRequirement>
    <decisionTable id="dt_ap" hitPolicy="COLLECT">
      <input id="i_ap1" label="Package"><inputExpression id="ie_ap1" typeRef="string"><text>package</text></inputExpression></input>
      <input id="i_ap2" label="Party Type"><inputExpression id="ie_ap2" typeRef="string"><text>partyType</text></inputExpression></input>
      <output id="o_ap1" label="App" name="app" typeRef="string"/>
      <output id="o_ap2" label="IsKyc" name="isKyc" typeRef="boolean"/>
      <rule id="ap1"><inputEntry id="api1"><text>&quot;Standard&quot;</text></inputEntry><inputEntry id="api2"><text>&quot;Person&quot;</text></inputEntry><outputEntry id="apo1"><text>&quot;PersonDetails&quot;</text></outputEntry><outputEntry id="apo2"><text>true</text></outputEntry></rule>
      <rule id="ap2"><inputEntry id="api3"><text>&quot;Standard&quot;</text></inputEntry><inputEntry id="api4"><text>&quot;Organisation&quot;</text></inputEntry><outputEntry id="apo3"><text>&quot;OrganisationDetails&quot;</text></outputEntry><outputEntry id="apo4"><text>true</text></outputEntry></rule>
      <rule id="ap3"><inputEntry id="api5"><text>&quot;Full&quot;</text></inputEntry><inputEntry id="api6"><text></text></inputEntry><outputEntry id="apo5"><text>&quot;ClientRoles&quot;</text></outputEntry><outputEntry id="apo6"><text>false</text></outputEntry></rule>
    </decisionTable>
  </decision>
  <inputData id="ID_ct" name="clientType"/>
  <inputData id="ID_rt" name="roleType"/>
  <inputData id="ID_cs" name="clientStatus"/>
  <inputData id="ID_pt" name="partyType"/>
  <dmndi:DMNDI><dmndi:DMNDiagram>
    <dmndi:DMNShape dmnElementRef="Decision_pkg"><dc:Bounds height="80" width="180" x="380" y="240"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="Decision_ap"><dc:Bounds height="80" width="180" x="380" y="390"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_ct"><dc:Bounds height="45" width="130" x="80" y="110"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_rt"><dc:Bounds height="45" width="130" x="260" y="110"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_cs"><dc:Bounds height="45" width="130" x="440" y="110"/></dmndi:DMNShape>
    <dmndi:DMNShape dmnElementRef="ID_pt"><dc:Bounds height="45" width="130" x="630" y="370"/></dmndi:DMNShape>
  </dmndi:DMNDiagram></dmndi:DMNDI>
</definitions>`;
