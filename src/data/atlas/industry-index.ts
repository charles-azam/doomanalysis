// The Industries page and site search share the same titles and paths.
type Industry = [title: string, slug: string, terms: string]
export const industryGroups: Record<string, Industry[]> = {
  Technology: [
    ['Robotics', 'robotics', 'robots humanoid supply companies'],
    ['Defence', 'defense', 'defense military arms industry contractors spending SIPRI aerospace ships procurement'],
    ['Semiconductors', 'semiconductors', 'chips lithography processors'],
  ],
  Power: [
    ['Energy balance', 'energy', 'primary energy balance'],
    ['Electricity', 'electricity', 'energy grid power mix'],
    ['Nuclear', 'nuclear', 'uranium reactors electricity'],
    ['Solar', 'solar', 'pv panels photovoltaics electricity'],
    ['Wind', 'wind', 'turbines electricity'],
    ['Batteries', 'batteries', 'electricity storage lithium ion'],
  ],
  Fuels: [
    ['Oil', 'oil', 'petroleum crude'],
    ['Natural gas', 'natural-gas', 'LNG methane'],
    ['Coal', 'coal', 'coal mining'],
    ['Fossil fuels', 'oil-gas-coal', 'oil gas coal comparison'],
  ],
  Materials: [
    ['Steel', 'steel', 'iron coke'],
    ['Copper', 'copper', 'metal'],
    ['Aluminium', 'aluminium', 'aluminum bauxite'],
    ['Critical minerals', 'critical-minerals', 'rare earths cobalt lithium nickel'],
    ['Cement', 'cement', 'concrete'],
    ['Plastics', 'plastics', 'chemical polymers'],
  ],
  Health: [
    [
      'Medicine',
      'medicine',
      'pharmaceuticals drugs vaccines hospitals health insulin antibiotics antibodies scanners isotopes',
    ],
  ],
  Building: [
    [
      'Housing',
      'housing',
      'homes houses flats apartments dwellings construction building rent rents overcrowding slums property prices retrofit',
    ],
  ],
  'Food & land': [
    ['Agriculture & food', 'agriculture', 'wheat crops farms production'],
    ['Fertilizers', 'fertilizers', 'fertilisers ammonia nitrogen agriculture'],
    ['Forestry', 'forestry', 'wood timber paper'],
    ['Water', 'water', 'freshwater irrigation'],
  ],
  Transport: [
    ['Transport overview', 'transport', 'transportation'],
    ['Automotive', 'automotive', 'cars vehicles electric'],
    ['Shipping', 'shipping', 'maritime cargo ports'],
    ['Railways', 'railways', 'train rail'],
    ['Aviation', 'aviation', 'air aircraft'],
  ],
}
