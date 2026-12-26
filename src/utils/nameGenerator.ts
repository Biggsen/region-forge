const prefixes = [
  'Aby', 'Ame', 'Anc', 'Ara', 'Ash', 'Ast', 'Aur',
  'Bal', 'Ban', 'Bas', 'Bla', 'Ble', 'Bri', 'Bro', 'Brim', 'Bur',
  'Cal', 'Cen', 'Cob', 'Com', 'Cop', 'Cor', 'Cos', 'Cry', 'Crys', 'Cur',
  'Dae', 'Dar', 'Dem', 'Dia', 'Dra', 'Dus',
  'Eas', 'Eld', 'Eme', 'Enc', 'Ete',
  'Fal', 'Fel', 'For', 'Fro',
  'Gal', 'Gla', 'Gol', 'Gra', 'Grim',
  'Har', 'Hel', 'Hex', 'Hid', 'Hol',
  'Inn', 'Ion', 'Iro',
  'Jad',
  'Kam', 'Kel', 'Kra',
  'Lig', 'Los', 'Low', 'Lun', 'Lux',
  'Mal', 'Mar', 'Met', 'Mid', 'Mor', 'Mort', 'Mys',
  'Neb', 'Nex', 'Nor', 'Nyx',
  'Oba', 'Obs', 'Ony', 'Oth', 'Out',
  'Plu', 'Pro', 'Pyra', 'Pyro',
  'Quae', 'Qua',
  'Rav', 'Rex', 'Rub', 'Rune',
  'Sac', 'Sap', 'Sha', 'Sil', 'Ska', 'Sol', 'Soli', 'Ste', 'Sum',
  'Tal', 'Thu', 'Tin', 'Top', 'Tur',
  'Umb', 'Umbra', 'Upp',
  'Vaal', 'Val', 'Ven', 'Verd', 'Vex', 'Vor',
  'Whi', 'Wes', 'Wyrm',
  'Xer',
  'Yll',
  'Zan', 'Zeph', 'Zin', 'Zor'
]

const suffixes = [
  'ado', 'ania', 'area', 'aria',
  'badlands', 'basin', 'bastion', 'bay', 'bluff', 'bounds',
  'calia', 'canyon', 'castle', 'citadel', 'cliff', 'cove', 'crest', 'crown', 'crossing',
  'depths', 'demesne', 'descent', 'domain', 'donia',
  'empire', 'enclave', 'enia', 'eria', 'esi', 'ethia', 'expanse',
  'falls', 'field', 'fissure', 'forest', 'fort', 'frontier',
  'gate', 'glade', 'grove',
  'harbor', 'haven', 'heartland', 'heath', 'highlands', 'hills', 'hold', 'hollow',
  'ithia',
  'keep', 'kingdom', 'kora',
  'lake', 'land', 'landia', 'lara', 'lowlands',
  'marches', 'marsh', 'meadow', 'moor', 'mountains',
  'nara', 'noria',
  'onia', 'oria', 'outpost',
  'palace', 'passage', 'peak', 'plains', 'plateau', 'pond', 'port', 'province',
  'quarter',
  'ravine', 'reach', 'realm', 'region', 'reliquary', 'reliquum', 'refuge', 'ridge', 'rift', 'rise', 'river',
  'sanctuary', 'sanctum', 'scar', 'seat', 'shelf', 'shire', 'spring', 'span', 'steppes', 'stream', 'stretch', 'summit', 'swamp',
  'territory', 'threshold', 'throne', 'tower', 'tos',
  'uria',
  'vale', 'valley', 'vara', 'verge', 'vos',
  'ward', 'wastes', 'watch', 'wilds', 'wound',
  'zone'
]

const themes = [
  'Ancient', 'Aurora', 'Bard', 'Basilisk', 'Bear', 'Blessed',
  'Cartographer', 'Centaur', 'Champion', 'Chimera', 'Chronicler', 'Comet', 'Conqueror', 'Crown', 'Crystal', 'Cursed',
  'Dawn', 'Destiny', 'Divine', 'Dragon', 'Dusk', 'Dwarf',
  'Eagle', 'Earth', 'Echo', 'Eclipse', 'Elf', 'Ember', 'Eternal', 'Exile', 'Explorer',
  'Fate', 'Fire', 'Frost',
  'Giant', 'Glacier', 'Gorgon', 'Griffin',
  'Hawk', 'Herald', 'Holy', 'Horizon', 'Hunter', 'Hydra',
  'Ice', 'Inferno',
  'Knight',
  'Legacy', 'Leviathan', 'Light', 'Lion', 'Lightning',
  'Mage', 'Magic', 'Maelstrom', 'Midnight', 'Minotaur', 'Mist', 'Monk', 'Moon', 'Mystic', 'Myth',
  'Nomad', 'Noon',
  'Omen', 'Oracle', 'Owl',
  'Paladin', 'Pathfinder', 'Pegasus', 'Phoenix', 'Pilgrim', 'Priest', 'Profane',
  'Ranger', 'Raven', 'Relic',
  'Sacred', 'Sage', 'Sentinel', 'Seer', 'Serpent', 'Shadow', 'Silence', 'Sovereign', 'Star', 'Stillness', 'Storm', 'Sunrise', 'Sunset',
  'Tempest', 'Throne', 'Thunder', 'Tide', 'Twilight',
  'Unicorn',
  'Void', 'Voyager',
  'Warden', 'Wanderer', 'Warrior', 'Watcher', 'Water', 'Wind', 'Wizard', 'Wolf',
  'Wyvern',
  'Zenith'
]

const connectors = ['of', 'the', 'in', 'at', 'by', 'near', 'beyond', 'within', 'under', 'over']

const complexSyllables = [
  'ame', 'anc', 'ara',
  'bal', 'ble', 'bro', 'bur',
  'cob', 'cop', 'cry', 'cur',
  'da', 'dar', 'dia', 'do', 'dra', 'drae',
  'eme', 'enc', 'ete',
  'fen', 'for', 'fro',
  'gol', 'gra', 'gyr',
  'hal', 'hid', 'hol',
  'iro', 'isk',
  'jad', 'jol',
  'ka', 'kael', 'kel', 'ko', 'kora', 'kyr',
  'la', 'li', 'lir', 'lo', 'lun',
  'ma', 'mar', 'mo', 'mor', 'mu', 'myn',
  'na', 'nar', 'nor', 'no',
  'obs', 'ony',
  'plu', 'pro',
  'qua', 'qor',
  'ra', 'rav', 'rin', 'ro', 'ryl',
  'sa', 'sac', 'sap', 'sar', 'sen', 'sek', 'sha', 'sil', 'ste',
  'tho', 'thra', 'tin', 'to', 'tor', 'tyr',
  'uln',
  'va', 'vak', 'val', 'vel', 'vo', 'vor', 'vu',
  'whi', 'wyr',
  'xa', 'xel',
  'yi', 'yra',
  'ze', 'zin', 'zor', 'zyn', 'zo'
]

// Medieval village name generator - Clean historical place names
const namePrefixes = [
  'Ram', 'Nar', 'Aln', 'Ilf', 'Tim', 'Aber', 'Auch', 'Wolf', 'Wind', 'Kel',
  'Leur', 'Bor', 'Por', 'Aqu', 'Brad', 'Gray', 'Rother', 'Abing', 'Wave',
  'North', 'South', 'East', 'West', 'Little', 'Great', 'Old', 'New', 'High',
  'Low', 'Upper', 'Lower', 'Middle', 'Far', 'Near', 'Long', 'Short', 'Broad',
  'Narrow', 'Deep', 'Shallow', 'Wide', 'Tiny', 'Big', 'Small', 'Black', 'White',
  'Red', 'Green', 'Blue', 'Golden', 'Silver', 'Iron', 'Stone', 'Wood', 'Water',
  'Ash', 'Oak', 'Elm', 'Beech', 'Pine', 'Cedar', 'Maple', 'Birch', 'Willow', 'Hazel',
  'Thorn', 'Bramble', 'Heather', 'Fern', 'Moss', 'Ivy', 'Rose', 'Lily', 'Daisy', 'Violet',
  'Fox', 'Hare', 'Deer', 'Stag', 'Hawk', 'Eagle', 'Raven', 'Crow', 'Swan', 'Duck',
  'Badger', 'Otter', 'Weasel', 'Mole', 'Hedgehog', 'Squirrel', 'Mouse', 'Rat', 'Cat', 'Dog',
  'Cold', 'Warm', 'Bright', 'Dark', 'Clear', 'Misty', 'Foggy', 'Stormy', 'Calm', 'Wild',
  'Swift', 'Slow', 'Quick', 'Steady', 'Gentle', 'Rough', 'Smooth', 'Sharp', 'Blunt', 'Soft',
  'Fair', 'Foul', 'Sweet', 'Sour', 'Fresh', 'Stale', 'Clean', 'Dirty', 'Rich', 'Poor',
  'Happy', 'Sad', 'Merry', 'Gloomy', 'Cheerful', 'Somber', 'Lively', 'Quiet', 'Busy', 'Still',
  'Bla', 'Whi', 'Re', 'Gre', 'Blu', 'Gol', 'Sil', 'Iro', 'Sto', 'Woo', 'Wat',
  'As', 'Oa', 'El', 'Be', 'Pi', 'Ce', 'Ma', 'Bi', 'Wi', 'Ha',
  'Tho', 'Bra', 'Hea', 'Fe', 'Mo', 'Iv', 'Ro', 'Li', 'Da', 'Vi',
  'Fo', 'Ha', 'De', 'Sta', 'Haw', 'Eag', 'Rav', 'Cro', 'Swa', 'Du',
  'Bad', 'Ott', 'Wea', 'Mol', 'Hed', 'Squ', 'Mou', 'Ra', 'Ca', 'Do'
]

const nameRoots = [
  'horn', 'wick', 'mouth', 'combe', 'ford', 'ston', 'uthven', 'vercraig',
  'dinny', 'pine', 'rip', 'd', 'bost', 'oughton', 'folk', 'thaethwy', 'arine',
  'ford', 'cott', 'hithe', 'don', 'meet', 'brook', 'bruk', 'dale', 'bridge', 'mill',
  'church', 'cross', 'stone', 'wood', 'field', 'meadow', 'hill', 'moor',
  'marsh', 'fen', 'heath', 'ridge', 'valley', 'spring', 'well', 'pond',
  'lake', 'river', 'stream', 'creek', 'bay', 'harbor', 'port', 'town',
  'village', 'hamlet', 'stead', 'wick', 'by', 'thorpe', 'ton', 'ham', 'ley',
  'den', 'hurst', 'combe', 'bury', 'castle', 'tower', 'keep', 'hall', 'manor',
  'grange', 'farm', 'cottage', 'house', 'inn', 'tavern', 'market', 'fair',
  'gate', 'wall', 'bank', 'side', 'end', 'head', 'foot', 'top', 'bottom',
  'cliff', 'peak', 'summit', 'crest', 'slope', 'bank', 'shore', 'shor', 'beach', 'coast', 'island',
  'peninsula', 'cape', 'point', 'spit', 'bar', 'reef', 'shoal', 'sand', 'gravel', 'clay',
  'chalk', 'flint', 'granite', 'marble', 'slate', 'limestone', 'sandstone', 'basalt', 'obsidian', 'quartz',
  'copper', 'tin', 'lead', 'zinc', 'nickel', 'cobalt', 'manganese', 'chromium', 'tungsten', 'molybdenum',
  'amber', 'jade', 'opal', 'agate', 'onyx', 'jasper', 'carnelian', 'chalcedony', 'malachite', 'azurite',
  'thistle', 'nettle', 'dock', 'plantain', 'dandelion', 'clover', 'vetch', 'trefoil', 'sorrel', 'chickweed',
  'bracken', 'reed', 'rush', 'sedge', 'grass', 'wheat', 'barley', 'oats', 'rye', 'corn',
  'apple', 'pear', 'plum', 'cherry', 'berry', 'nut', 'acorn', 'chestnut', 'walnut', 'hazelnut',
  'yerd', 'cort', 'lene', 'shor', 'bruk', 'fild', 'meed', 'hil', 'mor', 'marsh',
  'fen', 'heth', 'ridg', 'valy', 'sprng', 'wel', 'pond', 'lak', 'rivr', 'strem',
  'crik', 'bay', 'harb', 'prt', 'twn', 'vill', 'hamlt', 'sted', 'wik', 'bi', 'thorp', 'ton', 'ham', 'ley',
  'den', 'hurst', 'comb', 'buri', 'castl', 'towr', 'kep', 'hal', 'manr', 'grang', 'frm', 'cottg', 'hous', 'in', 'taver', 'markt', 'fayr', 'gat', 'wal', 'ban', 'sid', 'end', 'hed', 'fut', 'top', 'botm'
]

const nameSuffixes = [
  'by', 'ton', 'ham', 'wick', 'ford', 'bridge', 'mill', 'church', 'cross',
  'stone', 'wood', 'field', 'meadow', 'hill', 'moor', 'marsh', 'fen', 'heath',
  'ridge', 'valley', 'spring', 'well', 'pond', 'lake', 'river', 'stream',
  'creek', 'bay', 'harbor', 'port', 'town', 'village', 'hamlet', 'stead',
  'thorpe', 'ley', 'den', 'hurst', 'combe', 'bury', 'castle', 'tower', 'keep',
  'hall', 'manor', 'grange', 'farm', 'cottage', 'house', 'inn', 'tavern',
  'market', 'fair', 'gate', 'wall', 'bank', 'side', 'end', 'head', 'foot',
  'top', 'bottom', 'mouth', 'combe', 'ford', 'wick', 'by', 'ton', 'ham',
  'land', 'shire', 'mere', 'water', 'pool', 'beck', 'burn', 'gill', 'hope', 'law',
  'crag', 'scar', 'edge', 'side', 'way', 'path', 'road', 'street', 'lane', 'lene', 'alley',
  'yard', 'yerd', 'close', 'court', 'cort', 'square', 'place', 'row', 'terrace', 'avenue', 'drive', 'crescent',
  'park', 'garden', 'orchard', 'grove', 'copse', 'spinney', 'thicket', 'brake', 'shaw', 'holt',
  'fold', 'stall', 'barn', 'shed', 'store', 'warehouse', 'shop', 'market', 'fair', 'mart',
  'forge', 'furnace', 'kiln', 'oven', 'hearth', 'fire', 'flame', 'ember', 'spark', 'glow',
  'fild', 'meed', 'hil', 'mor', 'marsh', 'fen', 'heth', 'ridg', 'valy', 'sprng', 'wel', 'pond', 'lak', 'rivr', 'strem',
  'crik', 'bay', 'harb', 'prt', 'twn', 'vill', 'hamlt', 'sted', 'wik', 'bi', 'thorp', 'ton', 'ham', 'ley',
  'den', 'hurst', 'comb', 'buri', 'castl', 'towr', 'kep', 'hal', 'manr', 'grang', 'frm', 'cottg', 'hous', 'in', 'taver', 'markt', 'fayr', 'gat', 'wal', 'ban', 'sid', 'end', 'hed', 'fut', 'top', 'botm'
]

const authenticVillageNames = [
  'Carniga', 'Flauch', 'Weimich', 'Sloat', 'Maceria', 'Bracken', 'Thornby',
  'Marshwood', 'Stonebridge', 'Windermere', 'Blackwater', 'Whitehaven',
  'Redcliffe', 'Greenfield', 'Bluebell', 'Goldenbrook', 'Silverdale',
  'Ironforge', 'Woodhaven', 'Waterford', 'Northwich', 'Southport',
  'Eastbourne', 'Westminster', 'Littlehampton', 'Great Yarmouth',
  'Oldham', 'Newcastle', 'Highbury', 'Lowestoft', 'Upper Heyford',
  'Lower Hutt', 'Middlewich', 'Farnham', 'Nearby', 'Longford',
  'Shortwood', 'Broadstairs', 'Narrowgate', 'Deepdale', 'Shallowford',
  'Widecombe', 'Tinybrook', 'Bigbury', 'Smallbridge', 'Ramshorn',
  'Alnwick', 'Ilfracombe', 'Wolford', 'Timeston', 'Aberuthven',
  'Travercraig', 'Auchendinny', 'Wolfpine', 'Windrip', 'Keld',
  'Leurbost', 'Boroughton', 'Narfolk', 'Porthaethwy', 'Aquarine',
  'Bradford', 'Graycott', 'Rotherhithe', 'Abingdon', 'Wavemeet',
  'Ashford', 'Oakdale', 'Elmwood', 'Beecham', 'Pinehurst', 'Cedarbrook', 'Mapleton', 'Birchfield', 'Willowby', 'Hazelton',
  'Thornhill', 'Brambleford', 'Heatherfield', 'Fernbrook', 'Mossley', 'Ivybridge', 'Rosewood', 'Lilydale', 'Daisyfield', 'Violetbank',
  'Foxcroft', 'Harefield', 'Deerbrook', 'Stagford', 'Hawksworth', 'Eaglebrook', 'Ravencliff', 'Crowborough', 'Swansea', 'Duckmarsh',
  'Badgerford', 'Otterburn', 'Weaselton', 'Molehill', 'Hedgeford', 'Squirrelton', 'Mousehole', 'Rathole', 'Catford', 'Dogwood',
  'Coldbrook', 'Warmley', 'Brighton', 'Darkwater', 'Clearwell', 'Mistley', 'Foggybottom', 'Stormbridge', 'Calmwater', 'Wildwood',
  'Swiftford', 'Slowbrook', 'Quickley', 'Steadyford', 'Gentlebrook', 'Roughwater', 'Smoothley', 'Sharphill', 'Bluntford', 'Softwater',
  'Fairfield', 'Foulbridge', 'Sweetwater', 'Sourbrook', 'Freshford', 'Stalebridge', 'Cleanwater', 'Dirtybrook', 'Richford', 'Poorwater',
  'Happybrook', 'Sadford', 'Merrywater', 'Gloomybrook', 'Cheerford', 'Somberwater', 'Livelybrook', 'Quietford', 'Busywater', 'Stillbrook',
  'Amberford', 'Jadebrook', 'Opalwater', 'Agateford', 'Onyxbrook', 'Jasperwater', 'Carnelianford', 'Chalcedonybrook', 'Malachitewater', 'Azuriteford',
  'Thistlebrook', 'Nettleford', 'Dockwater', 'Plantainbrook', 'Dandelionford', 'Cloverwater', 'Vetchbrook', 'Trefoilford', 'Sorrelwater', 'Chickweedbrook',
  'Brackenford', 'Reedwater', 'Rushbrook', 'Sedgeford', 'Grasswater', 'Wheatbrook', 'Barleyford', 'Oatswater', 'Ryebrook', 'Cornford',
  'Applebrook', 'Pearford', 'Plumwater', 'Cherrybrook', 'Berryford', 'Nutwater', 'Acornbrook', 'Chestnutford', 'Walnutwater', 'Hazelnutbrook'
]

const quirkyElements = [
  'Whispering', 'Laughing', 'Sleeping', 'Dancing', 'Singing', 'Weeping',
  'Hidden', 'Forgotten', 'Ancient', 'Mysterious', 'Enchanted', 'Blessed',
  'Cursed', 'Golden', 'Silver', 'Iron', 'Copper', 'Bronze', 'Crystal',
  'Emerald', 'Ruby', 'Sapphire', 'Amber', 'Jade', 'Pearl', 'Diamond'
]

const animalElements = [
  'Fox', 'Wolf', 'Bear', 'Deer', 'Hare', 'Rabbit', 'Owl', 'Eagle', 'Hawk',
  'Crow', 'Raven', 'Swan', 'Duck', 'Goose', 'Horse', 'Cow', 'Sheep', 'Pig',
  'Cat', 'Dog', 'Mouse', 'Rat', 'Snake', 'Fish', 'Frog', 'Toad', 'Bee',
  'Butterfly', 'Dragon', 'Phoenix', 'Griffin', 'Unicorn'
]

// Nether-specific naming elements with otherworldly/eldritch themes (no nether blocks)
const netherPrefixes = [
  // Alien/Otherworldly prefixes
  'Xyr', 'Mor', 'Khor', 'Azr', 'Vex', 'Nyx', 'Zor', 'Kra', 'Dem', 'Hel',
  'Xyrrath', 'Mor\'gath', 'Khorvus', 'Azrak', 'Vexrath', 'Nyxmar', 'Zorvath', 'Kra\'thul', 'Dem\'rath', 'Hel\'gath',
  'Chth', 'Nihil', 'Ebon', 'Umbral', 'Void', 'Rift', 'Abyss', 'Chaos', 'Doom', 'Grim',
  'Chthonic', 'Voidscar', 'Riftmarrow', 'Abyssal', 'Chaotic', 'Doomed', 'Grimdark',
  // Dark medieval/cursed vibes
  'Bleak', 'Ashen', 'Black', 'Infernal', 'Scourged', 'Bloodfire', 'Hollow', 'Oblivion', 'Withered',
  'Cursed', 'Forsaken', 'Damned', 'Blighted', 'Corrupted', 'Tainted', 'Defiled', 'Desecrated',
  'Ancient', 'Forgotten', 'Lost', 'Abandoned', 'Ruined', 'Decayed', 'Rotting', 'Festering',
  'Cruel', 'Vile', 'Wicked', 'Malicious', 'Sinister', 'Malevolent', 'Nefarious', 'Diabolical',
  // Traditional nether elements (no blocks)
  'Infer', 'Hell', 'Fire', 'Ash', 'Ember', 'Blaze', 'Soul', 'Wither', 'Nether',
  'Crim', 'Warp', 'Dark', 'Shadow', 'Bone', 'Skull', 'Death', 'Ruin', 'Scorch', 'Burn', 'Flame', 'Magma', 'Lava',
  'Molten', 'Smoke', 'Fume', 'Cinder', 'Char', 'Coal', 'Red', 'Orange', 'Crimson', 'Warped'
]

const netherSuffixes = [
  // Otherworldly / eldritch
  'Abyss', 'Abyssal', 'Rift', 'Void', 'Null', 'Scar', 'Coil', 'Expanse', 'Sprawl',
  'Depths', 'Deep', 'Mire', 'Forge', 'Marrow', 'Nexus', 'Gate', 'Portal',
  'Breach', 'Threshold', 'Terminus', 'End', 'Core', 'Heart', 'Soul',
  'Chasm', 'Pit', 'Hollow', 'Sink', 'Vortex', 'Maelstrom', 'Convergence',

  // Dark medieval / cursed
  'Maw', 'Dominion', 'Crucible', 'Descent', 'Bastion', 'Veins', 'Reach', 'Marches',
  'Wasteland', 'Barrens', 'Waste', 'Ruins', 'Graveyard', 'Cemetery', 'Ossuary',
  'Dungeon', 'Prison', 'Gaol', 'Cells',
  'Torture', 'Suffering', 'Torment', 'Agony', 'Despair',
  'Penance', 'Judgement', 'Condemnation', 'Exile', 'Damnation',
  'Wrath', 'Retribution', 'Lament', 'Anguish', 'Misery',
  'Plague', 'Pestilence', 'Blight', 'Bane', 'Doom', 'Ruin', 'Destruction',
  'Decay', 'Corruption', 'Taint', 'Rot', 'Withering',

  // World / plane descriptors
  'Realm', 'Domain', 'Land', 'World', 'Dimension', 'Plane', 'Underreach',

  // Fire / infernal (no blocks)
  'Fire', 'Flame', 'Ember', 'Ash', 'Cinder', 'Smoke', 'Fume', 'Lava', 'Magma',
  'Endfire', 'Dead Flame',

  // Structures / traversal
  'Fortress', 'Stronghold', 'Citadel', 'Keep', 'Tower', 'Battlements', 'Ramparts', 'Walls',
  'Catacombs', 'Crypts', 'Tombs', 'Graves', 'Mausoleums',
  'Halls', 'Chambers', 'Vaults', 'Archives', 'Antechambers',
  'Corridors', 'Tunnels', 'Passages', 'Causeways', 'Bridges',
  'Watchtowers', 'Spires', 'Pylons', 'Obelisks',

  // Terrain / hostile geography
  'Desert', 'Heights', 'Peaks', 'Valleys', 'Caverns',
  'Caldera', 'Fissures', 'Vents', 'Basins', 'Shelves',
  'Ledges', 'Overhangs', 'Pillars', 'Columns'
]

const netherThemes = [
  // Eldritch / named forces
  'Xyrrath', 'Xalreth', 'Chthonic', 'Mor\'gath', 'Nihil', 'Ebon', 'Umbral',
  'Voidscar', 'Riftmarrow', 'Khorvus', 'Azrak', 'Nyxar', 'Vorath', 'Zeraph',
  'Kalthuun',

  // Definitive entities
  'The Chthonic', 'The Nihil', 'The Umbral', 'The Voidscar', 'The Riftmarrow',
  'The Ebon', 'The Azrak', 'The Null', 'The Unseen', 'The Nameless',
  'The Red Wake', 'The Black Deep', 'The Last Scar', 'The Shattered',

  // Dark medieval / cursed
  'The Bleak', 'The Ashen', 'The Black', 'The Infernal', 'The Scourged',
  'The Bloodfire', 'The Hollow', 'The Oblivion', 'The Withered',
  'The Cursed', 'The Forsaken', 'The Damned', 'The Blighted',
  'The Corrupted', 'The Tainted', 'The Defiled', 'The Desecrated',

  // Age / decay
  'The Ancient', 'The Forgotten', 'The Lost', 'The Abandoned',
  'The Ruined', 'The Decayed', 'The Rotting', 'The Festering',

  // Moral / intent
  'The Cruel', 'The Vile', 'The Wicked', 'The Malicious',
  'The Sinister', 'The Malevolent', 'The Nefarious', 'The Diabolical',
  'The Condemned', 'The Judged', 'The Punished', 'The Exiled',
  'The Unforgiven', 'The Broken', 'The Shackled',
  'The Screaming', 'The Weeping', 'The Howling',
  'The Endless', 'The Unyielding', 'The Consuming',

  // Abstract suffering
  'Woe', 'Despair', 'Torment', 'Agony', 'Suffering',
  'Plague', 'Pestilence', 'Blight', 'Curse', 'Bane',

  // Infernal descriptors
  'Infernal', 'Hellish', 'Fiery', 'Burning', 'Scorching',
  'Blazing', 'Searing', 'Smouldering', 'Charred',
  'Blistering', 'Fuming', 'Raging', 'Seething', 'Boiling',
  'Cracked', 'Bleeding', 'Blackened',

  // Fire / ash concepts
  'Molten', 'Lava', 'Magma', 'Ash', 'Ember', 'Cinder',
  'Smoke', 'Fume', 'Ashfall', 'Afterburn',
  'Cinderwake', 'Graveheat', 'Endfire', 'Last Ember', 'Dead Flame',

  // Existential / void
  'Soul', 'Wither', 'Death', 'Doom', 'Chaos',
  'Void', 'Abyss', 'Darkness', 'Shadow',
  'Oblivion', 'Entropy', 'Ruinous',

  // Desolation
  'Grim', 'Desolate', 'Barren', 'Wasted', 'Ruined',

  // Nether-aligned (no blocks)
  'Crimson', 'Warped', 'Nether', 'Hell', 'Inferno',
  'Purgatory', 'Limbo',

  // Place-identifiers
  'Fortress', 'Bastion', 'Citadel', 'Stronghold',
  'Sanctum', 'Reliquary', 'Throne', 'Seat', 'Crown',
  'March', 'Depth', 'Depths', 'Below', 'Underrealm',
  'Waste', 'Desert', 'Barrens'
]

export function generateMedievalName(): string {
  const random = Math.random()
  
  // Different name patterns with different probabilities
  if (random < 0.3) {
    // Pattern: "Prefix + Suffix" (e.g., "Dramonia", "Mystaria") - 30%
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)]
    return `${prefix}${suffix}`
  } else if (random < 0.55) {
    // Pattern: "Prefix + Syllable + Suffix" (e.g., "Drakamonia", "Myslaria") - 25%
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)]
    const syllable = complexSyllables[Math.floor(Math.random() * complexSyllables.length)]
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)]
    return `${prefix}${syllable}${suffix}`
  } else if (random < 0.75) {
    // Pattern: "Theme + Suffix" (e.g., "Dragonland", "Crystalrealm") - 20%
    const theme = themes[Math.floor(Math.random() * themes.length)]
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)]
    return `${theme}${suffix}`
  } else if (random < 0.95) {
    // Pattern: Complex multi-syllable name (e.g., "Kamalidumasana") - 20%
    const syllableCount = Math.floor(Math.random() * 2) + 3 // 3-4 syllables
    let complexName = ''
    for (let i = 0; i < syllableCount; i++) {
      const syllable = complexSyllables[Math.floor(Math.random() * complexSyllables.length)]
      complexName += syllable
    }
    // Capitalize first letter
    return complexName.charAt(0).toUpperCase() + complexName.slice(1)
  } else {
    // Pattern: "Theme + of + Theme" (e.g., "Dragon of Fire") - 5%
    const theme1 = themes[Math.floor(Math.random() * themes.length)]
    const theme2 = themes[Math.floor(Math.random() * themes.length)]
    return `${theme1} of ${theme2}`
  }
}

export function generateVillageName(): string {
  const random = Math.random()
  
  if (random < 0.4) {
    // Use authentic village names (already capitalized)
    return authenticVillageNames[Math.floor(Math.random() * authenticVillageNames.length)]
  } else if (random < 0.7) {
    // Combine prefix + root (clean, no internal caps)
    const prefix = namePrefixes[Math.floor(Math.random() * namePrefixes.length)]
    const root = nameRoots[Math.floor(Math.random() * nameRoots.length)]
    const combinedName = `${prefix}${root}`
    return combinedName.charAt(0).toUpperCase() + combinedName.slice(1)
  } else {
    // Combine root + suffix (clean, no internal caps)
    const root = nameRoots[Math.floor(Math.random() * nameRoots.length)]
    const suffix = nameSuffixes[Math.floor(Math.random() * nameSuffixes.length)]
    const combinedName = `${root}${suffix}`
    return combinedName.charAt(0).toUpperCase() + combinedName.slice(1)
  }
}

export function generateNetherName(): string {
  const random = Math.random()
  
  // Different name patterns with different probabilities (no pre-made names)
  if (random < 0.5) {
    // Pattern: "NetherPrefix + NetherSuffix" (e.g., "Xyrrath Abyss", "Mor'gath Expanse")
    const prefix = netherPrefixes[Math.floor(Math.random() * netherPrefixes.length)]
    const suffix = netherSuffixes[Math.floor(Math.random() * netherSuffixes.length)]
    return `${prefix} ${suffix}`
  } else {
    // Pattern: "NetherTheme + of + NetherTheme" (e.g., "Fire of Doom", "Void of Chaos")
    const theme1 = netherThemes[Math.floor(Math.random() * netherThemes.length)]
    const theme2 = netherThemes[Math.floor(Math.random() * netherThemes.length)]
    return `${theme1} of ${theme2}`
  }
}

// End dimension naming - ethereal, void/space themed (Prefix + Suffix)
const endPrefixes = [
  'Eshara', 'Vaelith', 'Korveth', 'Noxara', 'Zelphar', 'Cyrastra', 'Orenthyl', 'Velkor', 'Aelith', 'Vireth',
  'Thalorim', 'Ilyra', 'Serathis', 'Nerovar', 'Vaelorin', 'Kelthara', 'Otheryn', 'Lunareth', 'Elaris', 'Myreth',
  'Xylaris', 'Nytheron', 'Vespera', 'Aetheris', 'Zephyron', 'Caelith', 'Umbrath', 'Stellara', 'Nocthyr', 'Solareth',
  'Ethereon', 'Voidara', 'Astralis', 'Chorion', 'Endrith', 'Nexaris', 'Orionth', 'Polaris', 'Quasara', 'Rigelth'
]

const endSuffixes = [
  'Verge', 'Silence', 'Rift', 'Span', 'Meridian', 'Drift', 'Reach', 'Halo', 'Belt', 'Horizon',
  'Expanse', 'Void', 'Threshold', 'Gate', 'Shard', 'Vestige', 'Echo', 'Gleam', 'Pulse', 'Veil'
]

export function generateEndName(): string {
  const prefix = endPrefixes[Math.floor(Math.random() * endPrefixes.length)]
  const suffix = endSuffixes[Math.floor(Math.random() * endSuffixes.length)]
  return `${prefix} ${suffix}`
}

// Main functions that choose between overworld, nether, and end based on dimension
export function generateRegionName(dimension: 'overworld' | 'nether' | 'end'): string {
  if (dimension === 'nether') return generateNetherName()
  if (dimension === 'end') return generateEndName()
  return generateMedievalName()
}

export function generateVillageNameByWorldType(dimension: 'overworld' | 'nether' | 'end'): string {
  // Villages don't exist in the nether or end, so always use overworld village names
  return generateVillageName()
}

const junglePyramidAdjectives = [
  'Verdant', 'Emerald', 'Jade', 'Mossbound', 'Overgrown', 'Ancient', 'Sunken',
  'Hidden', 'Forgotten', 'Silent', 'Drowned', 'Rootbound', 'Canopy', 'Verdigris', 'Rainworn'
]
const junglePyramidRuins = [
  'Temple', 'Sanctum', 'Shrine', 'Pyramid', 'Vault', 'Hall', 'Reliquary',
  'Sanctuary', 'Altar', 'Ziggurat'
]
const junglePyramidEntities = [
  'Jaguar', 'Serpent', 'Sun', 'Moon', 'Canopy', 'Rain', 'Idol',
  'Spirit', 'Guardian', 'Watcher', 'Oracle'
]
const junglePyramidAncientNames = [
  'Xalora', 'Teshara', 'Icarun', 'Zarathi', 'Kethra', 'Ossaru',
  'Velkar', 'Mireth', 'Thalara', 'Zeruun'
]

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Two different entries from the same pool (no "Cache Cache"). Falls back if the pool has only one item. */
function pickTwoDistinct(arr: readonly string[]): [string, string] {
  if (arr.length < 2) {
    const only = arr[0] ?? ''
    return [only, only]
  }
  const first = pick(arr)
  const rest = arr.filter((x) => x !== first)
  const second = rest.length > 0 ? pick(rest) : first
  return [first, second]
}

export function generateJunglePyramidName(): string {
  const patterns = [
    () => `The ${pick(junglePyramidAdjectives)} ${pick(junglePyramidRuins)}`,
    () => `Temple of the ${pick(junglePyramidAdjectives)} ${pick(junglePyramidEntities)}`,
    () => `The ${pick(junglePyramidRuins)} of ${pick(junglePyramidAncientNames)}`,
    () => `The ${pick(junglePyramidEntities)} ${pick(junglePyramidRuins)}`
  ]
  return pick(patterns)()
}

type IglooPattern = (pools: IglooPools) => string

interface IglooPools {
  snow: string[]
  wind: string[]
  structures: string[]
  adjectives: string[]
  abstract: string[]
  terrain: string[]
  weirdCompounds: string[]
  weirdPhrases: string[]
  names: string[]
  curated: string[]
}

const iglooPools: IglooPools = {
  snow: ['Snow', 'Frost', 'Drift', 'Ice', 'Rime', 'Hoarfrost', 'Tundra', 'White', 'Pale'],
  wind: ['Gale', 'Wind', 'Gust', 'Veil', 'Sweep', 'Curl', 'Shear', 'Whisper'],
  structures: ['Igloo', 'Shelter', 'Dome', 'Hut', 'Hollow', 'Nest', 'Cell', 'Den', 'Form'],
  adjectives: ['Still', 'Quiet', 'Frozen', 'Bare', 'Distant', 'Lonely', 'Windworn', 'Half-Buried'],
  abstract: ['Silence', 'Cold', 'White', 'Storm', 'Night', 'Horizon', 'Frost', 'Drift'],
  terrain: ['Driftwall', 'Snowbank', 'Icefold', 'Frostline', 'Windbreak'],
  weirdCompounds: ['Driftskin', 'Snowveil', 'Icequiet', 'Frosthush', 'Windhollow'],
  weirdPhrases: ['Under White', 'Before the Storm', 'In Stillness', 'At the Drift', 'Beyond Frost'],
  names: ['Eira', 'Niko', 'Svala', 'Tor', 'Anja', 'Ivar', 'Runa', 'Kato', 'Eno', 'Lysa'],
  curated: [
    'Driftskin Igloo',
    'Snowveil Shelter',
    'Icequiet Dome',
    "Eira's Igloo",
    'Shelter Before the Storm'
  ]
}

const iglooPatterns: IglooPattern[] = [
  (p) => `${pick(p.snow)} ${pick(p.structures)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} of ${pick(p.abstract)}`,
  (p) => `${pick(p.wind)} ${pick(p.structures)}`,
  (p) => `${pick(p.terrain)} ${pick(p.structures)}`,
  (p) => `${pick(p.weirdCompounds)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} ${pick(p.weirdPhrases)}`,
  (p) => `${pick(p.names)}'s ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} of ${pick(p.names)}`
]

export function generateIglooName(): string {
  if (Math.random() < 0.2) {
    return pick(iglooPools.curated)
  }
  const pattern = pick(iglooPatterns)
  return pattern(iglooPools)
}

export function generateIglooNames(count: number): string[] {
  const results = new Set<string>()
  while (results.size < count) {
    results.add(generateIglooName())
  }
  return Array.from(results)
}

type DesertPyramidPattern = (pools: DesertPyramidPools) => string

interface DesertPyramidPools {
  desertMaterial: string[]
  adjectives: string[]
  structures: string[]
  abstract: string[]
  curated: string[]
}

const desertPyramidPools: DesertPyramidPools = {
  desertMaterial: ['Sand', 'Dune', 'Dust', 'Amber', 'Silt', 'Sun', 'Scorch', 'Ochre', 'Bone', 'Gilded'],
  adjectives: ['Ancient', 'Buried', 'Silent', 'Forgotten', 'Sealed', 'Entombed', 'Hollow', 'Bleached', 'Veiled'],
  structures: ['Pyramid', 'Tomb', 'Vault', 'Sanctum', 'Temple', 'Crypt', 'Sepulcher', 'Reliquary', 'Mausoleum'],
  abstract: ['Silence', 'Heat', 'Ash', 'Dunes', 'Horizon', 'Sun', 'Dust', 'Bones', 'Time'],
  curated: ['Amber Crypt', 'Scorch Hall', 'Dust Vault', 'Dune Sanctum', 'Bone Pyramid']
}

const desertPyramidPatterns: DesertPyramidPattern[] = [
  (p) => `${pick(p.desertMaterial)} ${pick(p.structures)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} of ${pick(p.abstract)}`,
  (p) => `${pick(p.desertMaterial)} ${pick(p.structures)}`
]

export function generateDesertPyramidName(): string {
  if (Math.random() < 0.15) {
    return pick(desertPyramidPools.curated)
  }

  const pattern = pick(desertPyramidPatterns)
  return pattern(desertPyramidPools)
}

export function generateDesertPyramidNames(count: number): string[] {
  const results = new Set<string>()

  while (results.size < count) {
    results.add(generateDesertPyramidName())
  }

  return Array.from(results)
}

// --- Desert well name generator (spec: tasks/desert-well-name-generator.ts) ---

const desertWellWordPools = {
  heat: [
    'Sun', 'Dune', 'Sand', 'Ember', 'Scorch', 'Sirocco', 'Dust', 'Arid', 'Blaze', 'Noon', 'Drift', 'Grit'
  ],
  relief: [
    'Rest', 'Refuge', 'Respite', 'Haven', 'Shelter', 'Pause', 'Mercy', 'Relief', 'Sanctuary'
  ],
  structures: ['Well', 'Cistern', 'Basin', 'Spring', 'Reservoir', 'Hollow'],
  adjectives: [
    'Quiet', 'Hidden', 'Last', 'Fading', 'Still', 'Deep', 'Shaded', 'Silent', 'Forgotten', 'Waiting', 'Cool'
  ],
  abstract: [
    'Silence', 'Heat', 'Thirst', 'Mirage', 'Horizon', 'Dust', 'Shade', 'Stillness', 'Drywind', 'Noon'
  ]
} as const

const desertWellPatterns = [
  '{heat} {relief}',
  '{heat} {structure}',
  '{adjective} {structure}',
  '{structure} of {abstract}',
  '{relief} of the {heat}'
] as const

function fillDesertWellPattern(pattern: string): string {
  return pattern
    .replace('{heat}', pick(desertWellWordPools.heat))
    .replace('{relief}', pick(desertWellWordPools.relief))
    .replace('{structure}', pick(desertWellWordPools.structures))
    .replace('{adjective}', pick(desertWellWordPools.adjectives))
    .replace('{abstract}', pick(desertWellWordPools.abstract))
}

export function generateDesertWellName(): string {
  return fillDesertWellPattern(pick(desertWellPatterns))
}

type PillagerOutpostPattern = (pools: PillagerOutpostPools) => string

interface PillagerOutpostPools {
  faction: string[]
  adjectives: string[]
  structures: string[]
  materials: string[]
  abstract: string[]
  curated: string[]
}

const pillagerOutpostPools: PillagerOutpostPools = {
  faction: ['Pillager', 'Raider', 'Marauder', 'Outlaw', 'Blackguard'],
  adjectives: ['Rough', 'Grim', 'Stark', 'Iron', 'Brutal', 'Cold', 'Bleak', 'Broken', 'Worn', 'Harsh'],
  structures: ['Outpost', 'Watchtower', 'Tower', 'Camp', 'Hold', 'Encampment', 'Post', 'Stockade', 'Fort'],
  materials: ['Iron', 'Timber', 'Spike', 'Bone', 'Ash', 'Blackwood'],
  abstract: ['Watch', 'Control', 'Dominion', 'Reach', 'Frontier', 'Guard', 'Territory', 'Line'],
  curated: ['Raider Outpost', 'Grim Watchtower', 'Iron Stockade', 'Marauder Camp', 'Blackguard Hold']
}

const pillagerOutpostPatterns: PillagerOutpostPattern[] = [
  (p) => `${pick(p.faction)} ${pick(p.structures)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} of ${pick(p.abstract)}`,
  (p) => `${pick(p.materials)} ${pick(p.structures)}`
]

export function generatePillagerOutpostName(): string {
  if (Math.random() < 0.15) {
    return pick(pillagerOutpostPools.curated)
  }
  const pattern = pick(pillagerOutpostPatterns)
  return pattern(pillagerOutpostPools)
}

export function generatePillagerOutpostNames(count: number): string[] {
  const results = new Set<string>()
  while (results.size < count) {
    results.add(generatePillagerOutpostName())
  }
  return Array.from(results)
}

type AncientCityPattern = (pools: AncientCityPools) => string

interface AncientCityPools {
  sculk: string[]
  adjectives: string[]
  structures: string[]
  abstract: string[]
  weirdCompounds: string[]
  weirdAbstract: string[]
  fragments: string[]
  curated: string[]
}

const ancientCityPools: AncientCityPools = {
  sculk: ['Sculk', 'Echo', 'Pulse', 'Vein', 'Warden', 'Sensor', 'Resonance', 'Signal'],
  adjectives: ['Ancient', 'Buried', 'Silent', 'Sunken', 'Hollow', 'Forgotten', 'Sealed', 'Still'],
  structures: ['Vault', 'Nexus', 'Conduit', 'Archive', 'Sanctum', 'Lattice', 'Core', 'Chamber'],
  abstract: ['Depths', 'Silence', 'Echoes', 'Pulse', 'Void', 'Below', 'Resonance', 'Stillness'],
  weirdCompounds: [
    'Echofold',
    'Sculkline',
    'Pulsewell',
    'Veinmesh',
    'Resonant Core',
    'Signal Lattice',
    'Warden Node'
  ],
  weirdAbstract: [
    'Below Silence',
    'Under Echo',
    'The Still Below',
    'Deep Signal',
    'The Listening Dark',
    'Substrate'
  ],
  fragments: ['Prime', 'Zero', 'Null', 'Inner', 'Outer'],
  curated: [
    'Echofold Nexus',
    'Sculkline Vault',
    'Pulsewell Conduit',
    'Signal Lattice Core',
    'Warden Node Chamber'
  ]
}

const ancientCityPatterns: AncientCityPattern[] = [
  (p) => `${pick(p.sculk)} ${pick(p.structures)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} of ${pick(p.abstract)}`,
  (p) => `${pick(p.weirdCompounds)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} ${pick(p.weirdAbstract)}`,
  (p) => `${pick(p.fragments)} ${pick(p.structures)}`
]

export function generateAncientCityName(): string {
  if (Math.random() < 0.2) {
    return pick(ancientCityPools.curated)
  }
  const pattern = pick(ancientCityPatterns)
  return pattern(ancientCityPools)
}

export function generateAncientCityNames(count: number): string[] {
  const results = new Set<string>()
  while (results.size < count) {
    results.add(generateAncientCityName())
  }
  return Array.from(results)
}

type TrailRuinsPattern = (pools: TrailRuinsPools) => string

interface TrailRuinsPools {
  archaeology: string[]
  time: string[]
  nature: string[]
  trail: string[]
  interpretation: string[]
  weirdCompounds: string[]
  weirdPhrases: string[]
  names: string[]
  curated: string[]
}

const trailRuinsPools: TrailRuinsPools = {
  archaeology: [
    'Shard', 'Fragment', 'Relic', 'Remnant',
    'Layer', 'Strata', 'Cache', 'Site', 'Find'
  ],
  time: ['Ancient', 'Weathered', 'Faded', 'Buried', 'Lost', 'Worn', 'Fallow', 'Settled'],
  nature: ['Moss', 'Root', 'Fern', 'Overgrowth', 'Soil', 'Clay', 'Vine'],
  trail: ['Trail', 'Path', 'Route', 'Crossing', 'Track', 'Passage'],
  interpretation: ['Marker', 'Signal', 'Camp', 'Hearth', 'Shrine', 'Boundary', 'Rest'],
  weirdCompounds: ['Splitlayer', 'Dustmark', 'Trailskin', 'Rootsignal', 'Clayecho', 'Pathfold'],
  weirdPhrases: [
    'Under the Path',
    'Before the Crossing',
    'Along the Old Route',
    'Beneath the Trail'
  ],
  names: ['Edda', 'Torren', 'Mirel', 'Karo', 'Sven', 'Lysa', 'Bren', 'Ira'],
  curated: [
    'Moss Shard Site',
    'Buried Relic Cache',
    'Faded Trail Marker',
    'Rootbound Fragment',
    'Lost Passage Remnant'
  ]
}

const trailRuinsPatterns: TrailRuinsPattern[] = [
  (p) => {
    const [a, b] = pickTwoDistinct(p.archaeology)
    return `${pick(p.nature)} ${a} ${b}`
  },
  (p) => {
    const [a, b] = pickTwoDistinct(p.archaeology)
    return `${pick(p.time)} ${a} ${b}`
  },
  (p) => `${pick(p.time)} ${pick(p.trail)} ${pick(p.interpretation)}`,
  (p) => `${pick(p.archaeology)} of the ${pick(p.trail)}`,
  (p) => `${pick(p.nature)} ${pick(p.archaeology)}`,
  (p) => `${pick(p.weirdCompounds)} ${pick(p.archaeology)}`,
  (p) => `${pick(p.archaeology)} ${pick(p.weirdPhrases)}`,
  (p) => `${pick(p.time)} ${pick(p.interpretation)} ${pick(p.archaeology)}`,
  (p) => `${pick(p.names)}'s ${pick(p.archaeology)}`,
  (p) => `${pick(p.archaeology)} of ${pick(p.names)}`
]

export function generateTrailRuinsName(): string {
  if (Math.random() < 0.2) {
    return pick(trailRuinsPools.curated)
  }
  const pattern = pick(trailRuinsPatterns)
  return pattern(trailRuinsPools)
}

export function generateTrailRuinsNames(count: number): string[] {
  const results = new Set<string>()
  while (results.size < count) {
    results.add(generateTrailRuinsName())
  }
  return Array.from(results)
}

// --- Ocean ruin (curated places + functions, weighted templates; optional seeded RNG) ---

const OCEAN_RUIN_PLACES = [
  'Reefwatch',
  'Tidehollow',
  'Brinewatch',
  'Coralreach',
  'Kelpward',
  'Saltmere',
  'Driftwake',
  'Shoalrest',
  'Currentfall',
  'Tideglass',
  'Brinescar',
  'Deeprest',
  'Deepreach',
  'Wakeharbor',
  'Lanternreef',
  'Saltreach',
  'Wakehollow',
  'Driftward',
  'Salthollow',
  'Reefwake',
  'Shoalmere',
  'Brinehollow',
  'Stormmere',
  'Pearlward',
  'Tidefall',
  'Coralscar',
  'Drownedmere',
  'Blackreef'
] as const

const OCEAN_RUIN_FUNCTIONS = [
  'Reliquary',
  'Anchorage',
  'Causeway',
  'Shrine',
  'Watch',
  'Treasury',
  'Crossing',
  'Beacon',
  'Sanctuary',
  'Archive',
  'Gate',
  'Tomb',
  'Hall',
  'Cell',
  'Wharf',
  'Bastion',
  'Tidegate',
  'Observatory'
] as const

const OCEAN_RUIN_CONDITIONS = [
  'Sunken',
  'Weathered',
  'Bleached',
  'Salted',
  'Forgotten',
  'Silent',
  'Drowned',
  'Broken',
  'Flooded',
  'Lost',
  'Ancient',
  'Barnacled',
  'Silted',
  'Reefbound',
  'Kelp-Choked',
  'Tideworn'
] as const

const OCEAN_RUIN_SEA_GODS = [
  'Nareth',
  'Othuun',
  'Velthor',
  'Korvath',
  'Thalor',
  'Myrra',
  'Vaelith',
  'Serakar'
] as const

const OCEAN_RUIN_SACRED_ELEMENTS = [
  'Prism',
  'Coral',
  'Saltstone',
  'Shell',
  'Pearl',
  'Blackglass',
  'Barnacle',
  'Kelp',
  'Moss'
] as const

const OCEAN_RUIN_NUMERALS = ['First', 'Second', 'Third', 'Fifth', 'Seventh', 'Ninth'] as const

/** "Shrine of Thalor" — functions that read well after "of". */
const OCEAN_RUIN_FORMAL_OF_FUNCTIONS = [
  'Shrine',
  'Sanctuary',
  'Treasury',
  'Tomb',
  'Reliquary',
  'Archive',
  'Observatory',
  'Beacon',
  'Gate',
  'Anchorage'
] as const

/** "The Ninth Reliquary of Othuun" — weighty relic-style nouns only. */
const OCEAN_RUIN_NUMBERED_FUNCTIONS = [
  'Reliquary',
  'Tomb',
  'Treasury',
  'Sanctuary',
  'Archive',
  'Shrine',
  'Gate',
  'Observatory',
  'Beacon',
  'Anchorage'
] as const

type OceanRuinTemplateType =
  | 'placeFunction'
  | 'conditionFunction'
  | 'godFunction'
  | 'placeOnly'
  | 'conditionPlace'
  | 'elementFunction'
  | 'godConditionFunction'
  | 'formalOfGod'
  | 'numberedRelic'

const OCEAN_RUIN_TEMPLATES: { weight: number; type: OceanRuinTemplateType }[] = [
  { weight: 35, type: 'placeFunction' },
  { weight: 20, type: 'conditionFunction' },
  { weight: 15, type: 'godFunction' },
  { weight: 10, type: 'placeOnly' },
  { weight: 8, type: 'conditionPlace' },
  { weight: 5, type: 'elementFunction' },
  { weight: 4, type: 'godConditionFunction' },
  { weight: 2, type: 'formalOfGod' },
  { weight: 1, type: 'numberedRelic' }
]

const OCEAN_RUIN_TEMPLATE_WEIGHT_TOTAL = OCEAN_RUIN_TEMPLATES.reduce((s, t) => s + t.weight, 0)

const OCEAN_RUIN_GENERIC_TWO_WORD = new Set([
  'stone hall',
  'sand ruin',
  'salt ruin',
  'weathered ruin',
  'ancient hall'
])

const OCEAN_RUIN_AWKWARD_TOKENS = new Set(['foam', 'gravel'])

type RandomSource = () => number

function hashOceanRuinSeed(seed: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Mulberry32 — deterministic stream for optional ocean-ruin seeds. */
function mulberry32(seed: number): RandomSource {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createOceanRuinRandom(seed?: number | string): RandomSource {
  if (seed === undefined) return () => Math.random()
  const n = typeof seed === 'number' ? seed >>> 0 : hashOceanRuinSeed(seed)
  return mulberry32(n)
}

function pickOceanRuin<T>(arr: readonly T[], random: RandomSource): T {
  return arr[Math.floor(random() * arr.length)] as T
}

function weightedPickOceanRuinTemplate(random: RandomSource): OceanRuinTemplateType {
  let r = random() * OCEAN_RUIN_TEMPLATE_WEIGHT_TOTAL
  for (const t of OCEAN_RUIN_TEMPLATES) {
    r -= t.weight
    if (r < 0) return t.type
  }
  return OCEAN_RUIN_TEMPLATES[OCEAN_RUIN_TEMPLATES.length - 1].type
}

function isOceanRuinNumberedRelicName(tokens: string[]): boolean {
  return (
    tokens.length >= 5 &&
    tokens[0].toLowerCase() === 'the' &&
    tokens[tokens.length - 2].toLowerCase() === 'of'
  )
}

function tokenNorm(t: string): string {
  return t.toLowerCase().replace(/[^a-z0-9']/g, '')
}

/** Brinewatch Watch, Tidegate Gate, Salt Salt, >4 words (except numbered relic), generic pairs, awkward tokens. */
export function isValidOceanRuinName(name: string): boolean {
  const tokens = name.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return false

  for (const w of tokens) {
    const n = tokenNorm(w)
    if (OCEAN_RUIN_AWKWARD_TOKENS.has(n)) return false
  }

  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokenNorm(tokens[i])
    const b = tokenNorm(tokens[i + 1])
    if (a !== '' && a === b) return false
    if (a === 'current' && b === 'salt') return false
    if (b.length >= 3 && a.endsWith(b)) return false
  }

  if (tokens.length >= 2) {
    const pair = `${tokenNorm(tokens[0])} ${tokenNorm(tokens[1])}`
    if (OCEAN_RUIN_GENERIC_TWO_WORD.has(pair)) return false
  }

  if (tokens.length > 4 && !isOceanRuinNumberedRelicName(tokens)) return false

  return true
}

function polishOceanRuinName(raw: string): string {
  return raw
    .trim()
    .split(/\s+/)
    .map(p => (/^of$/i.test(p) ? 'of' : p))
    .join(' ')
}

function buildOceanRuinFromTemplate(type: OceanRuinTemplateType, random: RandomSource): string {
  const place = () => pickOceanRuin(OCEAN_RUIN_PLACES, random)
  const func = () => pickOceanRuin(OCEAN_RUIN_FUNCTIONS, random)
  const condition = () => pickOceanRuin(OCEAN_RUIN_CONDITIONS, random)
  const god = () => pickOceanRuin(OCEAN_RUIN_SEA_GODS, random)
  const element = () => pickOceanRuin(OCEAN_RUIN_SACRED_ELEMENTS, random)
  const numeral = () => pickOceanRuin(OCEAN_RUIN_NUMERALS, random)

  switch (type) {
    case 'placeFunction':
      return `${place()} ${func()}`
    case 'conditionFunction':
      return `${condition()} ${func()}`
    case 'godFunction':
      return `${god()}'s ${func()}`
    case 'placeOnly':
      return place()
    case 'conditionPlace':
      return `${condition()} ${place()}`
    case 'elementFunction':
      return `${element()} ${func()}`
    case 'godConditionFunction':
      return `${god()}'s ${condition()} ${func()}`
    case 'formalOfGod':
      return `${pickOceanRuin(OCEAN_RUIN_FORMAL_OF_FUNCTIONS, random)} of ${god()}`
    case 'numberedRelic':
      return `The ${numeral()} ${pickOceanRuin(OCEAN_RUIN_NUMBERED_FUNCTIONS, random)} of ${god()}`
    default:
      return `${place()} ${func()}`
  }
}

function tryBuildOceanRuinName(random: RandomSource): string {
  const type = weightedPickOceanRuinTemplate(random)
  return polishOceanRuinName(buildOceanRuinFromTemplate(type, random))
}

const OCEAN_RUIN_MAX_ATTEMPTS_PER_NAME = 96
const OCEAN_RUIN_PRIMARY_TRIES = 20

export function generateOceanRuinName(seed?: number | string): string {
  const random = createOceanRuinRandom(seed)
  for (let i = 0; i < OCEAN_RUIN_PRIMARY_TRIES; i++) {
    const candidate = tryBuildOceanRuinName(random)
    if (isValidOceanRuinName(candidate)) return candidate
  }
  for (let j = 0; j < 24; j++) {
    const fallback = polishOceanRuinName(`${pickOceanRuin(OCEAN_RUIN_PLACES, random)} ${pickOceanRuin(OCEAN_RUIN_FUNCTIONS, random)}`)
    if (isValidOceanRuinName(fallback)) return fallback
  }
  return polishOceanRuinName(`${pickOceanRuin(OCEAN_RUIN_PLACES, random)} ${pickOceanRuin(OCEAN_RUIN_FUNCTIONS, random)}`)
}

export function generateOceanRuinNames(count: number, seed?: number | string): string[] {
  const random = createOceanRuinRandom(seed)
  const out = new Set<string>()
  let guard = 0
  const maxTotal = Math.max(count * 200, 5000)
  while (out.size < count && guard < maxTotal) {
    guard++
    let added = false
    for (let i = 0; i < OCEAN_RUIN_MAX_ATTEMPTS_PER_NAME; i++) {
      const candidate = tryBuildOceanRuinName(random)
      if (isValidOceanRuinName(candidate) && !out.has(candidate)) {
        out.add(candidate)
        added = true
        break
      }
    }
    if (!added) break
  }
  return Array.from(out)
}

// --- Swamp hut (witch hut / bog shelter names) ---

type SwampHutPattern = (pools: SwampHutPools) => string

interface SwampHutPools {
  bog: string[]
  structures: string[]
  moods: string[]
  witchy: string[]
  weirdCompounds: string[]
  names: string[]
  curated: string[]
}

const swampHutPools: SwampHutPools = {
  bog: ['Bog', 'Fen', 'Mire', 'Morass', 'Slough', 'Marsh', 'Sump', 'Quag', 'Drip', 'Moss', 'Reed', 'Cattail'],
  structures: ['Hut', 'Shed', 'Hovel', 'Perch', 'Roost', 'Shack', 'Cabin', 'Lair', 'Cot'],
  moods: ['of Still Water', 'at Blackwater', 'Beyond the Reeds', 'Under Catkins', 'Where Frogs Sing', 'in the Murk'],
  witchy: ['Cauldron', 'Hex', 'Brew', 'Charm', 'Ward', 'Grim', 'Veil', 'Tallow', 'Nightshade', 'Belladonna'],
  weirdCompounds: ['Mirewhisper', 'Bogcroft', 'Fenwick', 'Sloughborn', 'Catkinmere', 'Toadlamp', 'Mosshollow'],
  names: ['Hester', 'Morga', 'Ysolde', 'Thistle', 'Bram', 'Corvin', 'Nyx', 'Sable', 'Wren', 'Vex'],
  curated: [
    'Mirewhisper Hut',
    'Catkinmere Cot',
    'The Toadlamp Perch',
    'Nightshade Hovel',
    'Bogcroft Shed'
  ]
}

const swampHutPatterns: SwampHutPattern[] = [
  (p) => `${pick(p.weirdCompounds)} ${pick(p.structures)}`,
  (p) => `${pick(p.bog)} ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} ${pick(p.moods)}`,
  (p) => `${pick(p.witchy)} ${pick(p.structures)}`,
  (p) => `${pick(p.names)}'s ${pick(p.structures)}`,
  (p) => `${pick(p.structures)} of ${pick(p.names)}`,
  (p) => `${pick(p.bog)} ${pick(p.witchy)} ${pick(p.structures)}`
]

export function generateSwampHutName(): string {
  if (Math.random() < 0.18) {
    return pick(swampHutPools.curated)
  }
  return pick(swampHutPatterns)(swampHutPools)
}

export function generateSwampHutNames(count: number): string[] {
  const results = new Set<string>()
  while (results.size < count) {
    results.add(generateSwampHutName())
  }
  return Array.from(results)
}

// --- Woodland mansion (stately / gloomy manor names) ---

type WoodlandMansionPattern = (pools: WoodlandMansionPools) => string

interface WoodlandMansionPools {
  adjectives: string[]
  woods: string[]
  estates: string[]
  moods: string[]
  weirdCompounds: string[]
  curated: string[]
}

const woodlandMansionPools: WoodlandMansionPools = {
  adjectives: [
    'Blackened', 'Crooked', 'Drear', 'Forgotten', 'Gloaming', 'Hollow', 'Mossbound', 'Shattered', 'Silent', 'Weeping',
    'Widow', 'Witch', 'Bramble', 'Rootbound', 'Fogbound'
  ],
  woods: ['Oak', 'Birch', 'Elder', 'Thicket', 'Grove', 'Canopy', 'Wildwood', 'Mirk', 'Hollow', 'Fen'],
  estates: ['Manor', 'Hall', 'House', 'Estate', 'Keep', 'Hearth', 'Seat', 'Chateau', 'Court', 'Tower'],
  moods: ['of Still Air', 'of Long Shadows', 'at Dusk', 'in the Deep Wood', 'Beyond the Path', 'Under Moss'],
  weirdCompounds: ['Thornwick', 'Blackbriar', 'Duskmarch', 'Hollowmere', 'Gloomcroft', 'Mossharrow', 'Ravenfold'],
  curated: [
    'Blackbriar Hall',
    'Hollowmere Manor',
    'The Gloaming Seat',
    'Mossharrow Estate',
    'Duskmarch Keep'
  ]
}

const woodlandMansionPatterns: WoodlandMansionPattern[] = [
  (p) => `${pick(p.adjectives)} ${pick(p.woods)} ${pick(p.estates)}`,
  (p) => `The ${pick(p.adjectives)} ${pick(p.estates)}`,
  (p) => `${pick(p.weirdCompounds)} ${pick(p.estates)}`,
  (p) => `${pick(p.estates)} ${pick(p.moods)}`,
  (p) => `${pick(p.woods)} ${pick(p.estates)} ${pick(p.moods)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.weirdCompounds)}`
]

export function generateWoodlandMansionName(): string {
  if (Math.random() < 0.18) {
    return pick(woodlandMansionPools.curated)
  }
  return pick(woodlandMansionPatterns)(woodlandMansionPools)
}

// --- Buried Treasure name generator (spec: tasks/buried_treasure_name_generator_spec.md) ---

const BURIED_TREASURE_OBJECTS = [
  'Cache', 'Hoard', 'Chest', 'Strongbox', 'Lockbox', 'Coffer', 'Stash', 'Vault', 'Booty', 'Bounty', 'Reliquary'
]

const BURIED_TREASURE_ADJECTIVES = [
  'Buried', 'Sunken', 'Forgotten', 'Salt-Stained', 'Ancient', 'Hidden', 'Lost', 'Weathered', 'Gilded', 'Rusted',
  'Blackened', 'Drifted', 'Dusty', 'Sealed', 'Forsaken', 'Drowned', 'Bleached', 'Stormworn'
]

const BURIED_TREASURE_OWNERS = [
  'Blacktide', 'Marrow Jack', 'Calder', 'Durnan', 'Virel', 'Red Kellan', 'Storm Garrick', 'Harrick', 'Old Fen',
  'Gravehook', 'Salt Mara', 'Thorne', 'Morrow Pike', 'Edda Vane', 'Cutter Voss'
]

const BURIED_TREASURE_PLACES = [
  'Reef', 'Cove', 'Mangrove', 'Dune', 'Shore', 'Tide', 'Lagoon', 'Shoal', 'Cliff', 'Hollow', 'Inlet', 'Coast', 'Bay', 'Sandbar', 'Marsh'
]

const BURIED_TREASURE_BANNED_WORDS = ['Treasure', 'Loot', 'Gold', 'Riches']

type BuriedTreasurePatternId = 'owner_object' | 'adj_object' | 'place_object' | 'adj_place_object' | 'owner_lost_object' | 'object_of_owner_or_place'

const BURIED_TREASURE_PATTERN_WEIGHTS: { id: BuriedTreasurePatternId; weight: number }[] = [
  { id: 'owner_object', weight: 30 },
  { id: 'adj_object', weight: 30 },
  { id: 'place_object', weight: 15 },
  { id: 'adj_place_object', weight: 15 },
  { id: 'owner_lost_object', weight: 7 },
  { id: 'object_of_owner_or_place', weight: 3 },
]

function pickWeightedBuriedTreasurePattern(): BuriedTreasurePatternId {
  const total = BURIED_TREASURE_PATTERN_WEIGHTS.reduce((s, p) => s + p.weight, 0)
  let r = Math.random() * total
  for (const { id, weight } of BURIED_TREASURE_PATTERN_WEIGHTS) {
    r -= weight
    if (r <= 0) return id
  }
  return BURIED_TREASURE_PATTERN_WEIGHTS[0].id
}

function buildBuriedTreasureCandidate(pattern: BuriedTreasurePatternId): string {
  const obj = () => BURIED_TREASURE_OBJECTS[Math.floor(Math.random() * BURIED_TREASURE_OBJECTS.length)]
  const adj = () => BURIED_TREASURE_ADJECTIVES[Math.floor(Math.random() * BURIED_TREASURE_ADJECTIVES.length)]
  const owner = () => BURIED_TREASURE_OWNERS[Math.floor(Math.random() * BURIED_TREASURE_OWNERS.length)]
  const place = () => BURIED_TREASURE_PLACES[Math.floor(Math.random() * BURIED_TREASURE_PLACES.length)]

  switch (pattern) {
    case 'owner_object':
      return `${owner()}'s ${obj()}`
    case 'adj_object':
      return `The ${adj()} ${obj()}`
    case 'place_object':
      return `The ${place()} ${obj()}`
    case 'adj_place_object':
      return `The ${adj()} ${place()} ${obj()}`
    case 'owner_lost_object':
      return `${owner()}'s Lost ${obj()}`
    case 'object_of_owner_or_place':
      const o = obj()
      return Math.random() < 0.6 ? `The ${o} of ${owner()}` : `The ${o} of the ${place()}`
    default:
      return `${owner()}'s ${obj()}`
  }
}

function passesBuriedTreasureValidation(name: string): boolean {
  const words = name.split(/\s+/)
  for (const banned of BURIED_TREASURE_BANNED_WORDS) {
    if (name.includes(banned)) return false
  }
  for (let i = 0; i < words.length - 1; i++) {
    if (words[i].toLowerCase() === words[i + 1].toLowerCase()) return false
  }
  if (words.length < 2 || words.length > 5) return false
  return true
}

export function generateBuriedTreasureName(): string {
  const maxAttempts = 50
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const pattern = pickWeightedBuriedTreasurePattern()
    const candidate = buildBuriedTreasureCandidate(pattern).replace(/\s+/g, ' ').trim()
    if (passesBuriedTreasureValidation(candidate)) return candidate
  }
  return `${BURIED_TREASURE_OWNERS[0]}'s ${BURIED_TREASURE_OBJECTS[0]}`
}

// --- Ruined portal (rift / waygate names from the sample lexicon) ---

type RuinedPortalPattern = (pools: RuinedPortalPools) => string

interface RuinedPortalPools {
  adjectives: string[]
  nouns: string[]
  names: string[]
}

const ruinedPortalPools: RuinedPortalPools = {
  adjectives: [
    'Twilight', 'Silent', 'Lost', 'Ashen', 'Broken', 'Forgotten', 'Fallen', 'Weathered', 'Sundered', 'Forsaken',
    'Waning', 'Veiled', 'Shattered', 'Obsidian', 'Cinder', 'Blackened', 'Ember', 'Hollow', 'Ancient', 'Dusk'
  ],
  nouns: [
    'Rift', 'Arch', 'Gateway', 'Vestige', 'Portal', 'Transit', 'Breach', 'Doorway', 'Waygate', 'Threshold',
    'Conduit', 'Span', 'Passage', 'Remnant', 'Crossing'
  ],
  names: ['Orren', 'Selvar', 'Tharos', 'Vaelor', 'Drevan', 'Eldren', 'Caldris', 'Mareth', 'Veyran', 'Orvath']
}

/** Adjective+noun is listed three times so it lands about 3:1 against "Noun of Name". */
const ruinedPortalPatterns: RuinedPortalPattern[] = [
  (p) => `${pick(p.adjectives)} ${pick(p.nouns)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.nouns)}`,
  (p) => `${pick(p.adjectives)} ${pick(p.nouns)}`,
  (p) => `${pick(p.nouns)} of ${pick(p.names)}`
]

export function generateRuinedPortalName(): string {
  return pick(ruinedPortalPatterns)(ruinedPortalPools)
}

export function generateRuinedPortalNames(count: number): string[] {
  const results = new Set<string>()
  const maxAttempts = count * 50
  let attempts = 0
  while (results.size < count && attempts < maxAttempts) {
    results.add(generateRuinedPortalName())
    attempts++
  }
  return Array.from(results)
}

const RUINED_PORTAL_ADJECTIVES = new Set(ruinedPortalPools.adjectives)
const RUINED_PORTAL_NOUNS = new Set(ruinedPortalPools.nouns)
const RUINED_PORTAL_NAMES = new Set(ruinedPortalPools.names)

/** True when the name is `Adjective Noun` or `Noun of Name` from the ruined-portal pools. */
export function isValidRuinedPortalName(name: string): boolean {
  const ofParts = name.split(' of ')
  if (ofParts.length === 2) {
    return RUINED_PORTAL_NOUNS.has(ofParts[0]) && RUINED_PORTAL_NAMES.has(ofParts[1])
  }
  const parts = name.split(' ')
  return parts.length === 2 && RUINED_PORTAL_ADJECTIVES.has(parts[0]) && RUINED_PORTAL_NOUNS.has(parts[1])
}

// --- Ocean monument (weighted adjective/noun patterns plus a curated list) ---

type OceanMonumentPattern = (pools: OceanMonumentPools) => string

interface OceanMonumentPools {
  adjectives: string[]
  nouns: string[]
  names: string[]
}

const oceanMonumentPools: OceanMonumentPools = {
  adjectives: [
    // Ancient and architectural
    'Elder', 'Prismarine', 'Abyssal', 'Gilded',
    'Sovereign', 'Darkwater', 'Seaglass', 'Sunken',
    'Drowned', 'Forgotten', 'Ancient', 'Tidal',
    'Deepwater', 'Blacktide', 'Stormbound',

    // Mystical and esoteric
    'Hollow', 'Veiled', 'Unspoken', 'Nameless',
    'Pale', 'Blind', 'Eclipsed', 'Twilit',
    'Dreaming', 'Silent', 'Eternal', 'Unseeing',
    'Sundered', 'Shrouded', 'Forsaken',

    // Strange and evocative
    'Ninth', 'Last', 'Thrice-Bound', 'Saltbound',
    'Starless', 'Moonless', 'Weeping', 'Distant',
    'Inverted', 'Slumbering', 'Hushed', 'Unhallowed'
  ],

  nouns: [
    // Physical places
    'Sanctum', 'Temple', 'Spire',
    'Citadel', 'Keep', 'Chamber', 'Shrine',
    'Vault', 'Hold', 'Court', 'Throne',
    'Bastion', 'Beacon', 'Atrium',

    // Sacred and mysterious
    'Eye', 'Vigil', 'Oracle', 'Vesper',
    'Sepulchre', 'Altar', 'Ossuary', 'Lament',
    'Testament', 'Conclave', 'Penance',
    'Requiem', 'Covenant', 'Silence',

    // Strange structures and concepts. Hollow stays an adjective only, so it cannot pair with itself.
    'Maw', 'Threshold', 'Obelisk', 'Pillar',
    'Labyrinth', 'Aperture', 'Nadir', 'Axis',
    'Resonance', 'Veil', 'Crown',
    'Vestige'
  ],

  names: [
    'Aureth', 'Glyphis', 'Morvane', 'Pelagis',
    'Syrath', 'Quorin', 'Iskarel', 'Vanthe',
    'Lurien', 'Hadris',

    // Ancient, obscure names
    'Othrys', 'Vaelith', 'Nhalor', 'Ulthain',
    'Thessir', 'Ysil', 'Orveth', 'Naevor',
    'Ithrael', 'Velkhar', 'Ossyra', 'Thalune'
  ]
}

const oceanMonumentCompoundNames = [
  // Recognisable landmarks
  'Elderwatch',
  'Elderspire',
  'Hollowdeep',
  'Saltspire',
  'Tidewatch',
  'Stormhold',
  'Blackspire',

  // Esoteric and ceremonial
  'The Ninth Eye',
  'The Hollow Vigil',
  'The Drowned Choir',
  'The Unseeing Crown',
  'The Salt Testament',
  'The Pale Communion',
  'The Last Aperture',
  'The Sleeping Axis',
  'The Weeping Threshold',
  'The Nameless Depth',
  'The Thirteenth Bell',
  'The Silent Conclave',
  'The Inverted Throne',
  'The Starless Vesper',
  'The Unspoken Tide',
  'The Blind Oracle',
  'The Sundered Covenant',
  'The Deep Remembers',
  'The Hollow Vesper',
  'The Last Vesper',
  'The Ninth Vesper'
]

/** Slot counts are the weights: 8/20, 5/20, 3/20, 2/20, 2/20. */
const oceanMonumentPatterns: OceanMonumentPattern[] = [
  ...Array.from({ length: 8 }, () =>
    (p: OceanMonumentPools) =>
      `${pick(p.adjectives)} ${pick(p.nouns)}`
  ),
  ...Array.from({ length: 5 }, () =>
    (p: OceanMonumentPools) =>
      `${pick(p.nouns)} of ${pick(p.names)}`
  ),
  ...Array.from({ length: 3 }, () =>
    (p: OceanMonumentPools) =>
      `The ${pick(p.adjectives)} ${pick(p.nouns)}`
  ),
  ...Array.from({ length: 2 }, () =>
    (p: OceanMonumentPools) =>
      `${pick(p.names)}'s ${pick(p.nouns)}`
  ),
  ...Array.from({ length: 2 }, () =>
    () => pick(oceanMonumentCompoundNames)
  )
]

/** Same word twice. The generator rolls again instead of keeping these. */
const OCEAN_MONUMENT_AWKWARD_NAMES = new Set(['Silent Silence', 'The Silent Silence'])

export function generateOceanMonumentName(): string {
  for (let i = 0; i < 32; i++) {
    const name = pick(oceanMonumentPatterns)(oceanMonumentPools)
    if (!OCEAN_MONUMENT_AWKWARD_NAMES.has(name)) return name
  }
  return oceanMonumentCompoundNames[0]
}

export function generateOceanMonumentNames(count: number): string[] {
  const results = new Set<string>()
  const maxAttempts = count * 50
  let attempts = 0
  while (results.size < count && attempts < maxAttempts) {
    results.add(generateOceanMonumentName())
    attempts++
  }
  return Array.from(results)
}

/** True for a pool pattern or an exact curated compound name. */
export function isValidOceanMonumentName(name: string): boolean {
  if (OCEAN_MONUMENT_AWKWARD_NAMES.has(name)) {
    return false
  }

  if (oceanMonumentCompoundNames.includes(name)) {
    return true
  }

  const { adjectives, nouns, names } = oceanMonumentPools

  const words = name.startsWith('The ')
    ? name.slice(4).split(' ')
    : name.split(' ')

  if (
    words.length === 2 &&
    adjectives.includes(words[0]) &&
    nouns.includes(words[1])
  ) {
    return true
  }

  const ofMatch = /^(.+) of (.+)$/.exec(name)
  if (
    ofMatch &&
    nouns.includes(ofMatch[1]) &&
    names.includes(ofMatch[2])
  ) {
    return true
  }

  const possessiveMatch = /^(.+)'s (.+)$/.exec(name)
  if (
    possessiveMatch &&
    names.includes(possessiveMatch[1]) &&
    nouns.includes(possessiveMatch[2])
  ) {
    return true
  }

  return false
}

export {
  generateShipwreckShipName,
  generateShipwreckShipNames,
  generateShipwreckShipName as generateShipwreckName,
} from './shipwreckShipNameGenerator'

// Nether Fortress Name Generator — ancient military/sorcery places, distinct from Piglin bastions.

const NETHER_FORTRESS_PREFIXES = [
  'Ash', 'Ember', 'Cinder', 'Flame', 'Blaze', 'Inferno', 'Dread', 'Doom', 'Soul', 'Shadow',
  'Void', 'Wither', 'Bone', 'Basalt', 'Obsidian', 'Crimson', 'Scorch', 'Soot', 'Grim', 'Black',
  'Blood', 'Brim', 'Nether', 'Wart', 'Wraith', 'Hollow', 'Night', 'Ruin', 'Magma', 'Pyre'
] as const

const NETHER_FORTRESS_SUFFIXES = [
  'Watch', 'Gate', 'Spire', 'Reach', 'Fall', 'Hold', 'Keep', 'Crown', 'Throne', 'Veil',
  'Scar', 'Rift', 'Deep', 'Hollow', 'Guard', 'Ward', 'Forge', 'Bane', 'Wrath', 'March',
  'End', 'Rise', 'Bridge', 'Pass'
] as const

const NETHER_FORTRESS_NOUNS = [
  'Fortress', 'Citadel', 'Keep', 'Spire', 'Tower', 'Stronghold', 'Sanctum', 'Halls', 'Ramparts',
  'Garrison', 'Bulwark', 'Watchtower', 'Monastery', 'Temple', 'Sepulchre', 'Crucible', 'Shrine',
  'Necropolis', 'Cathedral', 'Dominion'
] as const

const NETHER_FORTRESS_ANCIENT_NAMES = [
  'Azrath', 'Valthor', 'Malachar', 'Netharis', 'Zareth', 'Velkar', 'Thalrath', 'Mordren',
  'Kaeloth', 'Vorath', 'Azhur', 'Sarthos', 'Morvane', 'Xaleth', 'Belrath', 'Otharis',
  'Vael', 'Zorath', 'Narveth', 'Kaldris'
] as const

const NETHER_FORTRESS_ADJECTIVES = [
  'Forsaken', 'Ashen', 'Blackened', 'Accursed', 'Eternal', 'Hollow', 'Scorched', 'Veiled',
  'Fallen', 'Shattered', 'Silent', 'Forgotten', 'Desecrated', 'Sealed', 'Sunken', 'Blighted',
  'Withered', 'Crimson', 'Nameless', 'Desolate'
] as const

/** Already include leading "the" for "{noun} of {phrase}" → Fortress of the Black Sun. */
const NETHER_FORTRESS_THEMATIC_PHRASES = [
  'the Eternal Flame', 'the Hollow King', 'the Ashen Order', 'the Silent Legion',
  'the First Flame', 'the Black Sun', 'the Withered', 'the Lost Souls',
  'the Burning Crown', 'the Nameless', 'the Crimson Order', 'the Last Watch',
  'the Fallen', 'the Undying', 'the Pale Flame', 'the Broken Seal'
] as const

type NetherFortressPatternId =
  | 'compound'
  | 'compound_noun'
  | 'noun_of_ancient'
  | 'ancient_possessive'
  | 'noun_of_theme'
  | 'the_adjective_noun'
  | 'ancient_noun'
  | 'ancient_alone'

const NETHER_FORTRESS_PATTERN_WEIGHTS: { id: NetherFortressPatternId; weight: number }[] = [
  { id: 'compound', weight: 25 },
  { id: 'compound_noun', weight: 20 },
  { id: 'noun_of_ancient', weight: 15 },
  { id: 'ancient_possessive', weight: 10 },
  { id: 'noun_of_theme', weight: 10 },
  { id: 'the_adjective_noun', weight: 10 },
  { id: 'ancient_noun', weight: 5 },
  { id: 'ancient_alone', weight: 5 },
]

const NETHER_FORTRESS_PATTERN_WEIGHT_TOTAL = NETHER_FORTRESS_PATTERN_WEIGHTS.reduce(
  (s, p) => s + p.weight,
  0
)

function netherFortressTokenNorm(token: string): string {
  return token.toLowerCase().replace(/[^a-z]/g, '')
}

/** Prefix + lowercased suffix → Witherwatch, Ashveil, Crimsonward. */
function netherFortressCompound(prefix: string, suffix: string): string {
  return `${prefix}${suffix.toLowerCase()}`
}

function pickNetherFortressWeightedPattern(): NetherFortressPatternId {
  let r = Math.random() * NETHER_FORTRESS_PATTERN_WEIGHT_TOTAL
  for (const { id, weight } of NETHER_FORTRESS_PATTERN_WEIGHTS) {
    r -= weight
    if (r <= 0) return id
  }
  return NETHER_FORTRESS_PATTERN_WEIGHTS[0].id
}

function buildNetherFortressCandidate(pattern: NetherFortressPatternId): string {
  const prefix = () => pick(NETHER_FORTRESS_PREFIXES)
  const suffix = () => pick(NETHER_FORTRESS_SUFFIXES)
  const noun = () => pick(NETHER_FORTRESS_NOUNS)
  const ancient = () => pick(NETHER_FORTRESS_ANCIENT_NAMES)
  const adjective = () => pick(NETHER_FORTRESS_ADJECTIVES)
  const theme = () => pick(NETHER_FORTRESS_THEMATIC_PHRASES)

  switch (pattern) {
    case 'compound':
      return netherFortressCompound(prefix(), suffix())
    case 'compound_noun':
      return `${netherFortressCompound(prefix(), suffix())} ${noun()}`
    case 'noun_of_ancient':
      return `${noun()} of ${ancient()}`
    case 'ancient_possessive':
      return `${ancient()}'s ${noun()}`
    case 'noun_of_theme':
      return `${noun()} of ${theme()}`
    case 'the_adjective_noun':
      return `The ${adjective()} ${noun()}`
    case 'ancient_noun':
      return `${ancient()} ${noun()}`
    case 'ancient_alone':
      return ancient()
    default:
      return netherFortressCompound(prefix(), suffix())
  }
}

function parseNetherFortressCompound(compound: string): { prefix: string; suffix: string } | null {
  let best: { prefix: string; suffix: string } | null = null
  for (const prefix of NETHER_FORTRESS_PREFIXES) {
    for (const suffix of NETHER_FORTRESS_SUFFIXES) {
      if (netherFortressCompound(prefix, suffix) !== compound) continue
      if (best == null || prefix.length > best.prefix.length) {
        best = { prefix, suffix }
      }
    }
  }
  return best
}

function netherFortressCompoundIsClean(prefix: string, suffix: string): boolean {
  const p = netherFortressTokenNorm(prefix)
  const s = netherFortressTokenNorm(suffix)
  if (p === s) return false
  if (p.length >= 3 && s.startsWith(p)) return false
  if (s.length >= 3 && p.endsWith(s)) return false
  return true
}

function netherFortressCompoundPairsCleanlyWithNoun(
  prefix: string,
  suffix: string,
  noun: string
): boolean {
  if (!netherFortressCompoundIsClean(prefix, suffix)) return false
  const n = netherFortressTokenNorm(noun)
  const p = netherFortressTokenNorm(prefix)
  const s = netherFortressTokenNorm(suffix)
  if (n === p || n === s) return false
  // Flamespire Spire / Bonewatch Watchtower
  if (s.length >= 3 && n.startsWith(s)) return false
  if (p.length >= 3 && n.startsWith(p)) return false
  return true
}

/**
 * Rejects stutter compounds (Shadowshadow), prefix/suffix echoes (Dreadkeep Keep, Flamespire Spire),
 * and adjacent duplicate tokens. Accepts only the weighted fortress patterns.
 */
export function isValidNetherFortressName(name: string): boolean {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (trimmed.length === 0) return false

  const tokens = trimmed.split(' ')
  const norms = tokens.map(netherFortressTokenNorm)
  for (let i = 0; i < norms.length - 1; i++) {
    if (norms[i] !== '' && norms[i] === norms[i + 1]) return false
  }

  // {prefix}{suffix}
  if (tokens.length === 1) {
    if ((NETHER_FORTRESS_ANCIENT_NAMES as readonly string[]).includes(tokens[0])) {
      return true
    }
    const parsed = parseNetherFortressCompound(tokens[0])
    return parsed != null && netherFortressCompoundIsClean(parsed.prefix, parsed.suffix)
  }

  // The {adjective} {noun}
  if (tokens.length === 3 && tokens[0] === 'The') {
    return (NETHER_FORTRESS_ADJECTIVES as readonly string[]).includes(tokens[1])
      && (NETHER_FORTRESS_NOUNS as readonly string[]).includes(tokens[2])
  }

  // {ancientName}'s {noun}
  const possessive = /^(.+)'s (.+)$/.exec(trimmed)
  if (possessive) {
    return (NETHER_FORTRESS_ANCIENT_NAMES as readonly string[]).includes(possessive[1])
      && (NETHER_FORTRESS_NOUNS as readonly string[]).includes(possessive[2])
  }

  // {noun} of {thematicPhrase}  (phrase already starts with "the")
  const ofTheme = /^(.+) of (the .+)$/.exec(trimmed)
  if (ofTheme) {
    return (NETHER_FORTRESS_NOUNS as readonly string[]).includes(ofTheme[1])
      && (NETHER_FORTRESS_THEMATIC_PHRASES as readonly string[]).includes(ofTheme[2])
  }

  // {noun} of {ancientName}
  const ofAncient = /^(.+) of (.+)$/.exec(trimmed)
  if (ofAncient) {
    return (NETHER_FORTRESS_NOUNS as readonly string[]).includes(ofAncient[1])
      && (NETHER_FORTRESS_ANCIENT_NAMES as readonly string[]).includes(ofAncient[2])
  }

  if (tokens.length === 2) {
    // {ancientName} {noun}
    if (
      (NETHER_FORTRESS_ANCIENT_NAMES as readonly string[]).includes(tokens[0])
      && (NETHER_FORTRESS_NOUNS as readonly string[]).includes(tokens[1])
    ) {
      return true
    }
    // {prefix}{suffix} {noun}
    if ((NETHER_FORTRESS_NOUNS as readonly string[]).includes(tokens[1])) {
      const parsed = parseNetherFortressCompound(tokens[0])
      return parsed != null
        && netherFortressCompoundPairsCleanlyWithNoun(parsed.prefix, parsed.suffix, tokens[1])
    }
  }

  return false
}

function tryBuildNetherFortressName(): string {
  return buildNetherFortressCandidate(pickNetherFortressWeightedPattern()).replace(/\s+/g, ' ').trim()
}

const NETHER_FORTRESS_MAX_ATTEMPTS = 64

export function generateNetherFortressName(): string {
  for (let i = 0; i < NETHER_FORTRESS_MAX_ATTEMPTS; i++) {
    const candidate = tryBuildNetherFortressName()
    if (isValidNetherFortressName(candidate)) return candidate
  }
  return netherFortressCompound(NETHER_FORTRESS_PREFIXES[0], NETHER_FORTRESS_SUFFIXES[0])
}

export function generateNetherFortressNames(count: number): string[] {
  const results = new Set<string>()
  const maxAttempts = Math.max(count * 200, 5000)
  let attempts = 0
  while (results.size < count && attempts < maxAttempts) {
    attempts++
    const candidate = tryBuildNetherFortressName()
    if (isValidNetherFortressName(candidate) && !results.has(candidate)) {
      results.add(candidate)
    }
  }
  return Array.from(results)
}

// Bastion Remnant Name Generator — settlement-style place names, not ruined-building labels.

const BASTION_PREFIXES = [
  'Ash', 'Ember', 'Cinder', 'Black', 'Gold', 'Gild', 'Blood', 'Bone', 'Iron', 'Dread',
  'Flame', 'Soot', 'Scorch', 'Grim', 'Char', 'Obsidian', 'Molten', 'Crimson', 'Soul', 'Brim',
  'Smoulder'
] as const

const BASTION_SUFFIXES = [
  'Hold', 'Keep', 'Guard', 'Reach', 'Fall', 'Deep', 'Maw', 'Hollow', 'Forge', 'Vault',
  'Spire', 'Gate', 'Watch', 'Scar', 'Crown', 'Fang', 'Wrath', 'Hearth', 'Throne', 'Bane'
] as const

const BASTION_NOUNS = [
  'Bastion', 'Citadel', 'Stronghold', 'Keep', 'Treasury', 'Vault', 'Halls', 'Ruins',
  'Chambers', 'Palace', 'Sanctum', 'Dominion', 'Bulwark', 'Ramparts', 'Garrison'
] as const

const BASTION_PIGLIN_NAMES = [
  'Ghorak', 'Brakk', 'Thurgan', 'Vargash', 'Krul', 'Morgath', 'Zhurak', 'Drazhul',
  'Gorvath', 'Kharzug', 'Grond', 'Urgath', 'Vorgul', 'Rhogar', 'Throkk', 'Zargoth'
] as const

const BASTION_ADJECTIVES = [
  'Gilded', 'Forsaken', 'Sunken', 'Fallen', 'Hollow', 'Blackened', 'Scorched', 'Sealed',
  'Forgotten', 'Accursed', 'Shattered', 'Buried', 'Ancient', 'Desecrated', 'Withered', 'Broken'
] as const

type BastionPatternId =
  | 'compound'
  | 'compound_noun'
  | 'piglin_possessive'
  | 'noun_of_piglin'
  | 'the_adjective_noun'
  | 'piglin_noun'
  | 'noun_of_compound_clan'

const BASTION_PATTERN_WEIGHTS: { id: BastionPatternId; weight: number }[] = [
  { id: 'compound', weight: 25 },
  { id: 'compound_noun', weight: 20 },
  { id: 'piglin_possessive', weight: 15 },
  { id: 'noun_of_piglin', weight: 15 },
  { id: 'the_adjective_noun', weight: 10 },
  { id: 'piglin_noun', weight: 10 },
  { id: 'noun_of_compound_clan', weight: 5 },
]

const BASTION_PATTERN_WEIGHT_TOTAL = BASTION_PATTERN_WEIGHTS.reduce((s, p) => s + p.weight, 0)

function bastionTokenNorm(token: string): string {
  return token.toLowerCase().replace(/[^a-z]/g, '')
}

/** Prefix + lowercased suffix → Ashhold, Blackfang, Crimsonfall. */
function bastionCompound(prefix: string, suffix: string): string {
  return `${prefix}${suffix.toLowerCase()}`
}

function pickBastionWeightedPattern(): BastionPatternId {
  let r = Math.random() * BASTION_PATTERN_WEIGHT_TOTAL
  for (const { id, weight } of BASTION_PATTERN_WEIGHTS) {
    r -= weight
    if (r <= 0) return id
  }
  return BASTION_PATTERN_WEIGHTS[0].id
}

function buildBastionCandidate(pattern: BastionPatternId): string {
  const prefix = () => pick(BASTION_PREFIXES)
  const suffix = () => pick(BASTION_SUFFIXES)
  const noun = () => pick(BASTION_NOUNS)
  const piglin = () => pick(BASTION_PIGLIN_NAMES)
  const adjective = () => pick(BASTION_ADJECTIVES)

  switch (pattern) {
    case 'compound':
      return bastionCompound(prefix(), suffix())
    case 'compound_noun':
      return `${bastionCompound(prefix(), suffix())} ${noun()}`
    case 'piglin_possessive':
      return `${piglin()}'s ${noun()}`
    case 'noun_of_piglin':
      return `${noun()} of ${piglin()}`
    case 'the_adjective_noun':
      return `The ${adjective()} ${noun()}`
    case 'piglin_noun':
      return `${piglin()} ${noun()}`
    case 'noun_of_compound_clan':
      return `${noun()} of the ${bastionCompound(prefix(), suffix())} Clan`
    default:
      return bastionCompound(prefix(), suffix())
  }
}

function parseBastionCompound(compound: string): { prefix: string; suffix: string } | null {
  let best: { prefix: string; suffix: string } | null = null
  for (const prefix of BASTION_PREFIXES) {
    for (const suffix of BASTION_SUFFIXES) {
      if (bastionCompound(prefix, suffix) !== compound) continue
      if (best == null || prefix.length > best.prefix.length) {
        best = { prefix, suffix }
      }
    }
  }
  return best
}

function bastionCompoundIsClean(prefix: string, suffix: string): boolean {
  const p = bastionTokenNorm(prefix)
  const s = bastionTokenNorm(suffix)
  if (p === s) return false
  if (p.length >= 3 && s.startsWith(p)) return false
  if (s.length >= 3 && p.endsWith(s)) return false
  return true
}

function bastionCompoundPairsCleanlyWithNoun(prefix: string, suffix: string, noun: string): boolean {
  if (!bastionCompoundIsClean(prefix, suffix)) return false
  const n = bastionTokenNorm(noun)
  return n !== bastionTokenNorm(prefix) && n !== bastionTokenNorm(suffix)
}

/**
 * Rejects stutter compounds (Goldgold), prefix/suffix echoes (Ashkeep Keep, Vaulthold Vault),
 * and adjacent duplicate tokens. Accepts only the weighted bastion patterns.
 */
export function isValidBastionName(name: string): boolean {
  const trimmed = name.trim().replace(/\s+/g, ' ')
  if (trimmed.length === 0) return false

  const tokens = trimmed.split(' ')
  const norms = tokens.map(bastionTokenNorm)
  for (let i = 0; i < norms.length - 1; i++) {
    if (norms[i] !== '' && norms[i] === norms[i + 1]) return false
  }

  // {prefix}{suffix}
  if (tokens.length === 1) {
    const parsed = parseBastionCompound(tokens[0])
    return parsed != null && bastionCompoundIsClean(parsed.prefix, parsed.suffix)
  }

  // The {adjective} {noun}
  if (tokens.length === 3 && tokens[0] === 'The') {
    return (BASTION_ADJECTIVES as readonly string[]).includes(tokens[1])
      && (BASTION_NOUNS as readonly string[]).includes(tokens[2])
  }

  // {piglinName}'s {noun}
  const possessive = /^(.+)'s (.+)$/.exec(trimmed)
  if (possessive) {
    return (BASTION_PIGLIN_NAMES as readonly string[]).includes(possessive[1])
      && (BASTION_NOUNS as readonly string[]).includes(possessive[2])
  }

  // {noun} of the {prefix}{suffix} Clan
  const ofClan = /^(.+) of the (.+) Clan$/.exec(trimmed)
  if (ofClan) {
    if (!(BASTION_NOUNS as readonly string[]).includes(ofClan[1])) return false
    const parsed = parseBastionCompound(ofClan[2])
    return parsed != null && bastionCompoundPairsCleanlyWithNoun(parsed.prefix, parsed.suffix, ofClan[1])
  }

  // {noun} of {piglinName}
  const ofPiglin = /^(.+) of (.+)$/.exec(trimmed)
  if (ofPiglin) {
    return (BASTION_NOUNS as readonly string[]).includes(ofPiglin[1])
      && (BASTION_PIGLIN_NAMES as readonly string[]).includes(ofPiglin[2])
  }

  if (tokens.length === 2) {
    // {piglinName} {noun}
    if (
      (BASTION_PIGLIN_NAMES as readonly string[]).includes(tokens[0])
      && (BASTION_NOUNS as readonly string[]).includes(tokens[1])
    ) {
      return true
    }
    // {prefix}{suffix} {noun}
    if ((BASTION_NOUNS as readonly string[]).includes(tokens[1])) {
      const parsed = parseBastionCompound(tokens[0])
      return parsed != null && bastionCompoundPairsCleanlyWithNoun(parsed.prefix, parsed.suffix, tokens[1])
    }
  }

  return false
}

function tryBuildBastionName(): string {
  return buildBastionCandidate(pickBastionWeightedPattern()).replace(/\s+/g, ' ').trim()
}

const BASTION_MAX_ATTEMPTS = 64

export function generateBastionName(): string {
  for (let i = 0; i < BASTION_MAX_ATTEMPTS; i++) {
    const candidate = tryBuildBastionName()
    if (isValidBastionName(candidate)) return candidate
  }
  // Deterministic fallback: favoured compound form, always valid from pools
  return bastionCompound(BASTION_PREFIXES[0], BASTION_SUFFIXES[0])
}

export function generateBastionNames(count: number): string[] {
  const results = new Set<string>()
  const maxAttempts = Math.max(count * 200, 5000)
  let attempts = 0
  while (results.size < count && attempts < maxAttempts) {
    attempts++
    const candidate = tryBuildBastionName()
    if (isValidBastionName(candidate) && !results.has(candidate)) {
      results.add(candidate)
    }
  }
  return Array.from(results)
}