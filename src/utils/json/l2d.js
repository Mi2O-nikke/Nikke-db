const timingAliases = {
  'smg': '', //self timing adjust better with 'g' flag
  'ar': 'ti:0,0.1,a',
  'sg': 'ti:0,0.7',
  'mg': 'ti:0,0.5,m',
  'xrl': 'ti:1,1,x',
  'srl': 'ti:0.7,0.3,s',
  'rl': 'ti:1.3,1.3,e|hit',
  'xsr': 'ti:1.3,1.3,r2',
  'sr': 'ti:1.3,1.3,r|hit',
}



const convertL2dData = (groups) => {
  const allCharacters = Object.entries(groups).flatMap(([group, characters]) => characters.map(([id, name, soundStr, zoomStr, timingStr]) => {
    // Expand timing aliases
    if (timingStr && timingStr in timingAliases) {
      timingStr = timingAliases[timingStr]
    }
    const obj = { group, name, id }
    if (soundStr && soundStr !== '') {
      soundStr.split('|').forEach(part => {
        const [type, values] = part.split(':')
        if (type === 'ac' && values) obj.ac = values
        if (type === 're' && values) obj.re = values})}
    if (zoomStr && typeof zoomStr === 'string') {
      const zoomConfig = {}
      let timingConfig = {}  // Separate timing config
      let animationType = 'fire'  // default to aim_fire
      
      zoomStr.split('|').forEach(part => {
        // Check for animation type flags
        if (part === 'hit') {
          animationType = 'hit'
          return
        }
        
        const [pose, values] = part.split(':')
        if (values) {
          const valueParts = values.split(',')
          
          if (pose === 'ti') {
            // Timing format: ti:delay,loopDuration,repeatFlag
            let repeatFlag = valueParts[2] || ''
            let gaugeupFlag = ''
            let audioMode = ''
            let customGaugeup = false
            let customGaugeupRepeat = false
            let customGaugeupR2 = false
            let animationDelay = false
            
            // Parse all flag types
            if (repeatFlag === 'r' || repeatFlag === 'e') {
              gaugeupFlag = repeatFlag
            } else if (repeatFlag === 'm') {
              audioMode = 'm'
            } else if (repeatFlag === 's') {
              customGaugeup = true
            } else if (repeatFlag === 'x') {
              gaugeupFlag = 'x'
              customGaugeupRepeat = true
            } else if (repeatFlag === 'r2') {
              gaugeupFlag = 'r2'
              customGaugeupR2 = true
            } else if (repeatFlag === 'g') {
              animationDelay = true
            }
            
            timingConfig = {
              delay: parseFloat(valueParts[0]) || 0,
              loopDuration: parseFloat(valueParts[1]) || 0,
              repeatFlag: repeatFlag,
              gaugeupFlag: gaugeupFlag,
              audioMode: audioMode,
              customGaugeup: customGaugeup,
              customGaugeupRepeat: customGaugeupRepeat,
              customGaugeupR2: customGaugeupR2,
              animationDelay: animationDelay
            }
          } else {
            // Zoom format: co/sc/fb/a:zoom,offsetX,offsetY[,delay,loopDuration,repeatFlag]
            const zoom = parseFloat(valueParts[0]) || 0.21
            const offsetX = parseFloat(valueParts[1]) || 0
            const offsetY = parseFloat(valueParts[2]) || 0
            const delay = parseFloat(valueParts[3]) || 0
            const loopDuration = parseFloat(valueParts[4]) || 0
            const repeatFlag = valueParts[5] || ''
            zoomConfig[pose] = { zoom, offsetX, offsetY, delay, loopDuration, repeatFlag }
          }
        }
      })
      
      // If timing was defined separately, apply it to all zoom poses
      if (Object.keys(timingConfig).length > 0) {
        Object.keys(zoomConfig).forEach(pose => {
          zoomConfig[pose] = { ...zoomConfig[pose], ...timingConfig }
        })
      }
      
      if (Object.keys(zoomConfig).length > 0) {
        obj.zoom = zoomConfig
        if (animationType === 'hit') obj.zoomAnimationType = 'hit'
      }
    }
    
    // Parse separate timing string (5th parameter)
    if (timingStr && typeof timingStr === 'string') {
      let animationType = 'fire'
      let gaugeupFlag = ''  // r or e flag for gaugeup sequence
      
      // Check for animation type flag
      if (timingStr.includes('|hit')) {
        animationType = 'hit'
        timingStr = timingStr.replace('|hit', '')  // Remove flag before parsing
      }
      
      const [type, values] = timingStr.split(':')
      if (type === 'ti' && values) {
        const valueParts = values.split(',')
        
        // Parse flags from 3rd parameter
        let repeatFlag = valueParts[2] || ''
        let gaugeupFlag = ''
        let audioMode = ''  // 'm' for ramping mode
        let customGaugeup = false  // 's' for custom character gaugeup (plays once)
        let customGaugeupRepeat = false  // 'x' for custom character gaugeup (repeats every cycle)
        let customGaugeupR2 = false  // 'r2' for custom character gaugeup + max (repeats like r)
        let animationDelay = false  // 'g' for extra 0.1s animation delay
        let trimmedFireMode = false  // 'a' for trimmed fire loop (0.15s while holding, full on release)
        
        // r and e are gaugeup flags
        // m is audio ramping mode
        // s is custom character gaugeup (once only)
        // x is custom character gaugeup (repeats every cycle like e)
        // r2 is custom character gaugeup + max (repeats like r but uses custom files)
        // g is animation delay (0.1s extra)
        // a is trimmed fire mode (0.15s loop while holding, full on release)
        if (repeatFlag === 'r' || repeatFlag === 'e') {
          gaugeupFlag = repeatFlag
        } else if (repeatFlag === 'm') {
          audioMode = 'm'
        } else if (repeatFlag === 's') {
          customGaugeup = true
        } else if (repeatFlag === 'x') {
          gaugeupFlag = 'x'  // Set gaugeupFlag so playGaugeUp is true
          customGaugeupRepeat = true
        } else if (repeatFlag === 'r2') {
          gaugeupFlag = 'r2'  // Set gaugeupFlag so playGaugeUp is true
          customGaugeupR2 = true
        } else if (repeatFlag === 'g') {
          animationDelay = true
        } else if (repeatFlag === 'a') {
          trimmedFireMode = true
        }
        
        obj.timing = {
          delay: parseFloat(valueParts[0]) || 0,
          loopDuration: parseFloat(valueParts[1]) || 0,
          repeatFlag: repeatFlag,
          gaugeupFlag: gaugeupFlag,
          audioMode: audioMode,
          customGaugeup: customGaugeup,
          customGaugeupRepeat: customGaugeupRepeat,
          customGaugeupR2: customGaugeupR2,
          animationDelay: animationDelay,
          trimmedFireMode: trimmedFireMode
        }
      }
      
      // Set animation type from timing string
      if (animationType === 'hit') {
        obj.zoomAnimationType = 'hit'
      }
    }
    
    return obj}))

  const charMap = Object.fromEntries(allCharacters.map(c => [c.id, c]))
  allCharacters.forEach(char => {
    const match = char.id.match(/^(.+?)_(\d+|0[0-9a-z]+|old|80)$/)
    if (match) {
      const baseChar = charMap[match[1]]
      // Inherit missing pose configs from base character
      if (baseChar?.zoom) {
        if (!char.zoom) {
          char.zoom = { ...baseChar.zoom }
        } else {
          if (baseChar.zoom.fb && !char.zoom.fb) char.zoom.fb = { ...baseChar.zoom.fb }
          if (baseChar.zoom.sc && !char.zoom.sc) char.zoom.sc = { ...baseChar.zoom.sc }
          if (baseChar.zoom.co && !char.zoom.co) char.zoom.co = { ...baseChar.zoom.co }
          if (baseChar.zoom.a && !char.zoom.a) char.zoom.a = { ...baseChar.zoom.a }
          if (baseChar.zoom.c && !char.zoom.c) char.zoom.c = { ...baseChar.zoom.c }
        }
      }
      // Inherit timing from base character
      if (baseChar?.timing && !char.timing) {
        char.timing = { ...baseChar.timing }
      }
      // Always inherit zoomAnimationType if base has it (for |hit flag)
      if (baseChar?.zoomAnimationType && !char.zoomAnimationType) {
        char.zoomAnimationType = baseChar.zoomAnimationType
      }
    }
  })
  return allCharacters
}
const l2dGroups = {


  '777': [
    ['c270', 'Blanc', '', 'sc:0.49,-200,490|co:0.6,30,30', 'ar'],
    ['c270_01', 'Blanc White Rabbit', 'ac:3d15', 'co:0.4,-150,60'],
    ['c270_02', 'Blanc No.77 Batter', 'ac:3d5,3o12', 'co:0.6,30,45'],
    ['c270_03', 'Blanc Fortune Express', 'ac:1d5,1o11,2o1,4d10', 'sc:0.2|co:0.6,-5,60'],
    ['c271', 'Noir', 'ac:2d5|re:4d2', 'sc:0.34,0,100|co:0.4,-120,40', 'sg'],
    ['c271_01', 'Noir Black Rabbit', 'ac:3d5,5d5', 'co:0.46,-100,30'],
    ['c271_02', 'Noir Baseball Cheerleader', '', 'co:0.42,-160,20'],
    ['c272', 'Rouge', 'ac:1d5|re:1d5,2d5', 'fb:0,50|sc:0.24,0,50|co:0.5,60,10', 'sr'],
    ['c272_01', 'Rouge Unlucky Rabbit', 'ac:2d10,3d3', 'fb:0.28,0,50|sc:0.24,0,50|co:0.5,60,-15'],
  ],

  'A.C.P.U.': [
    ['c030', 'Poli', 're:1d4,2d2', 'fb:0,110|sc:0.36,0,30|co:0.45,-40,40', 'sg'],
    ['c030_01', 'Poli Sweet Holic', '', 'fb:0,30'],
    ['c030_02', 'Poli Cheer Up Police', 'ac:2o5,4o8', 'fb:0,0'],
    ['c030_03', 'Poli Hidden Badge', 'ac:1d3,1o10,3d3,4d2', 'fb:0.215,120,-10|co:0.41,-30,35'],
    ['c032', 'Miranda', 'ac:1d5|re:2d2', 'sc:0.23,0,60|co:0.35,-160', 'ti:0,0.55,g'],
    ['c032_01', 'Miranda Thief of Justice', 'ac:1d5,1o9', 'fb:0.22,0,-20'],
    ['c033', 'Quiry', 'ac:2d4|re:1d5,3d1', 'sc:0.27,0,150|co:0.4,-60,30', 'rl'],
    ['c034', 'Quiry: Blind Rudolph', 'ac:1d3,3d6|re:2d6,4d3', 'fb:0.21,30|sc:0.28,0,60|co:0.55', 'mg'],
    ['favorite_c030', 'Poli@Favorite', '', 'fb:0.26,30'],
    ['favorite_c032', 'Miranda@Favorite', 'ac:2o5', 'fb:0.32,60'],
  ],

  'Absolute': [
    ['c090', 'Emma', 're:2d8', 'sc:0.3,0,50|co:0.38,-170,50', 'mg'],
    ['c090_01', 'Emma Color Me Red', 'ac:1d5,2o5'],
    ['c090_02', 'Emma Office Therapy', 'ac:3d5,3o10', 'fb:0.205,30,10|co:0.37,-170,65'],
    ['c091', 'Vesti', 're:1d8,2d4', 'sc:0.23,0,100|co:0.32,-160,30', 'rl'],
    ['c091_01', 'Vesti Ark Mage', 'ac:1d5,1o15,2o5,3o7', 'fb:0.245,45,-70|co:0.39,-180,15'],
    ['c092', 'Eunhwa', 'ac:1d5|re:3d5,4d3', 'fb:0.23,0,-50|sc:0.3,0,80|co:0.56,90,35', 'sr'],
    ['c093', 'Emma: Tactical Upgrade', 're:2o8', 'fb:0.215,30|sc:0.28|co:0.58,60,30', 'mg'],
    ['c093_01', 'Emma: Tactical Upgrade Secret Therapy', '', 'fb:0.22|co:0.61,60,30'],
    ['c094', 'Vesti: Tactical Upgrade', 'ac:1d5,1o10,2o5,4o5|re:1o5,2o8', 'co:0.55,-20,20', 'rl'],
    ['c094_01', 'Vesti: Tactical Upgrade Pure Beginner', '', 'fb:0.223,-140,-20'],
    ['c095', 'Eunhwa: Tactical Upgrade', 'ac:1d5,1o15,3o5|re:2o2', 'fb:0,0,30|re:3d3|sc:0.3,60|co:0.5,-160,125', 'sr'],
    ['c095_01', 'Eunhwa: Tactical Upgrade Day Off', 'ac:2o9', 'fb:0,0,30|co:0.45,-220,135'],
  ],

  'Academia': [
    ['c321', 'Marciana', 're:3d3', 'sc:0.28,100,90|co:0.46,0,40', 'sg'],
    ['c321_01', 'Marciana School Days', '', 'fb:0.25,0,-80|sc:0.31,0,100'],
    ['c322', 'Marciana: Marine Study', 're:2o8', 'sc:0.27,0,90|co:0.4,-160,30', 'ar'],
  ],

  'Aegis': [
    ['c350', 'Mast', 'ac:2o5|re:3d5', 'sc:0.25,0,50|co:0.51,-90,20', 'ti:0,0.76,g'],
    ['c350_01', 'Mast A Pirate\'s Heart', 'ac:3d5,5d10', 'co:0.5,-90,65'],
    ['c350_02', 'Mast the Driver', '', 'co:0.55,-20,40'],
    ['c350_old', 'Mast: Outdated'],
    ['c351', 'Anchor', 're:2d3,3d3', 'sc:0.31|co:0.33,-150,-30', 'rl'],
    ['c351_01', 'Anchor the Diver', 'ac:1d5', 'fb:0.20,-10,30|co:0.365,-120'],
    ['c352', 'Helm', 'ac:2o5|re:1d5,3d3', 'sc:0.3,0,150|co:0.48,-200,20', 'sr'],
    ['c352_01', 'Helm Chandelier', 'ac:3d10', 'fb:0.3,0,-180|co:0.52,-150,30'],
    ['c352_02', 'Helm Post-Shower Moment', 'ac:2d10,3d5', 'fb:0.24,0,-50|sc:0.2,0,30|co:0.488,-190,30'],
    ['c353', 'Helm: Aquamarine', 'ac:4o9', 'sc:0.66,-500,-30|co:0.33,-120', 'ar'],
    ['c354', 'Mast: Romantic Maid', 're:2d5,3d3', 'sc:0.24,0,90|co:0.35,-100,40', 'mg'],
    ['c354_01', 'Mast: Romantic Maid Tea Service', 'ac:2o8,5d2', 'fb:0.22,30,-20|sc:0.23,0,20|co:0.385,-60,60'],
    ['c355', 'Anchor: Innocent Maid', 'ac:6d5|re:2d2', 'fb:0.23,60,10|sc:0.3,0,100|co:0.36,-190,10', 'rl'],
    ['c355_01', 'Anchor: Innocent Maid Squishy Muffler', 'ac:1d3,4d3', 'fb:0.21,15,10|co:0.31,-145,60'],
    ['favorite_c352', 'Helm@Favorite', 'ac:1o5,3d5,4o5', 'fb:0.34,60'],
  ],

  'Ark Rangers': [
    ['c570', 'Ark Ranger Black', 'ac:4o8,6d14|re:2o5', 'fb:0.21,-30|co:0.38,-90,20', 'ar'],
    ['c570_99', 'Ark Ranger Black: Hood', '', 'fb:0.205,55,10'],
    ['c571', 'Ark Ranger Red', '', 'fb:0.23,0,-40'],
    ['c572', 'Ark Ranger Blue', '', 'fb:0.20,0,10'],
  ],

  'Best Seller': [
    ['c580', 'Phantom', 'ac:1d5,1o13,3d5|re:2o5,3d2', 'sc:0.25,0,-60|co:0.6,90', 'ar'],
    ['c580_01', 'Phantom Saint Thief', 'ac:3d5,4d58', 'sc:0.47,50,120|co:0.63,85,0'],
    ['c581', 'Arcana', 'ac:2o5,6o8|re:3d1', 'sc:0.23,0,90|co:0.35,-60,30', 'rl'],
    ['c582', 'Label', '', 'fb:0.21,50|sc:0.3,0,50|co:0.43,-60', 'ar'],
    ['c582_01', 'Label Occultist', 'ac:1o5,2o8,5d3,6d3', 'fb:0,15,-15'],
    ['c583', 'Arcana: Fortune Mate', 'ac:1d5,1o13,3o5|re:2o8,4d3', 'sc:0.27,0,10|co:0.55,-20,30', 'sg'],
    ['favorite_c580', 'Phantom@Favorite', 'ac:1d3,1o10,2o8', 'fb:0.23,-60,60'],
  ],

  'Botanic Garden': [
    ['c411', 'Flora', 'ac:1o6,3d5|re:4d5', 'fb:0.23,30,-30|sc:0.56,-250,100|co:0.45,0,30', 'mg'],
    ['c411_01', 'Flora Fairy Rabbit', 'ac:5d5', 'fb:0.23,-60,-40|co:0.44,5,-15'],
    ['c412', 'Trina', 'ac:4d10|re:2d8,3d5,4d2', 'sc:0.37,200|co:0.55,-30,60', 'rl'],
    ['c412_01', 'Trina Natural White', 'ac:1o5,6o8', 'co:0.54,-25,50'],
    ['favorite_c411', 'Flora@Favorite', 'ac:2d3,2o5,4o5', 'fb:0.35,60,-30'],
  ],

  'Cafe Sweety': [
    ['c140', 'Sugar', 'ac:2d5|re:1d7,2d4,3d5', 'fb:0,100|sc:0.23,0,60'],
    ['c140_01', 'Sugar Hard-Boiled', '', 'fb:0,100'],
    ['c140_02', 'Sugar Wild Backyard', 'ac:2d32', 'fb:0,100'],
    ['c140_03', 'Sugar Killer Rabbit', 'ac:3o8,4o8', 'fb:0.23,-60,-10|sc:0.6,-200,550'],
    ['c141', 'Milk', 'ac:2d20,3d5|re:4d2', 'sc:0.26,0,70'],
    ['c141_01', 'Milk Extreme Fighter', 'ac:2d20,3d5'],
    ['c142', 'Frima', 'ac:3d5|re:1d4,2d4', 'sc:0.36,100'],
    ['c142_01', 'Frima Sea of Sloth', 'ac:2d5'],
    ['c143', 'Milk: Blooming Bunny', 'ac:4d5,6o5|re:3d2', 'sc:0.26'],
    ['favorite_c140', 'Sugar@Favorite', 'ac:1o2,2o2,5d3', 'fb:0.35,60'],
    ['favorite_c141', 'Milk@Favorite', 'ac:2d5,3d3', 'fb:0.4,60,-80'],
    ['favorite_c142', 'Frima@Favorite', '', 'fb:0.31,60,-60'],
  ],

  'Cooking Oil': [
    ['c520', 'Bready', 'ac:1d5,2d3,3d6,4d2|re:2d4,3d3', 'sc:0.25'],
    ['c520_01', 'Bready Frosty Bite', 'ac:3d5,4d5,5d5'],
    ['c521', 'Crust', 'ac:1o12|re:2d5,3d2', 'sc:0.25'],
    ['c521_01', 'Crust Treat Chef', 'ac:1d3,4o8'],
    ['c522', 'Bready: Santa Stollen', 'ac:1d3,1o10,3d3,4o8|re:1d3,3d1', 'co:0.55,0,30|sc:0.25', 'sr'],
  ],

  'Counters': [
    ['c010', 'Rapi', 'ac:1d3,3d6'],
    ['c010_01', 'Rapi: Outdated', 'ac:1d3,3d6'],
    ['c010_02', 'Rapi White Promise', 'ac:1d3,3d6'],
    ['c010_03', 'Rapi Classic Vacation', 'ac:1d3'],
    ['c011', 'Neon', 'ac:1d15|re:2d4', 'sc:0.25'],
    ['c011_01', 'Neon Bling Bullet'],
    ['c012', 'Anis', 'ac:2d6,3d5|re:3d4', 'sc:0.42,0,40'],
    ['c014', 'Neon: Blue Ocean', 'ac:1d5,4d8,5d5|re:2d4', 'fb:0,0,50|sc:0.29'],
    ['c015', 'Anis: Sparkling Summer', 'ac:1d5,2d5|re:2o9,3o9,4o9,5o11', 'sc:0.6,0,520'],
    ['c016', 'Rapi: Red Hood', '', 'sc:0.25'],
    ['c016_01', 'Rapi: Red Hood Red Flavor', 'ac:2d5,2o3,6d5', 'fb:0.23,0,20|sc:0.27'],
    ['c016_02', 'Rapi: Red Hood Cherished Red', 'ac:2d5,3d5', 'sc:0.28,0,-60'],
    ['c016_03', 'Rapi: Red Hood Shining Light', 'ac:4d5'],
    ['c017', 'Anis: Star', 'ac:2o5,4o5|re:2o5', 'fb:0.23,0,-50|sc:0.3,0,200'],
    ['c017_01', 'Anis: Starlight', 'ac:1o5,3o8', 'fb:0.26,0,-80|sc:0.27,60,-50'],
    ['c017_02', 'Anis: Star T.T.STAR', 'ac:1o1,6d3,7d5', 'fb:0.21'],
    ['c018', 'Neon: Vision Eye', 'ac:2o5,3o4,4o6,6d35o2,7o3|re:2o5', 'fb:0.23|sc:0.25|co:0.65,-60,-60', 'xrl'],
    ['c018_01', 'Neon: Vision Eye Dear Grace', 'ac:1d3,2d13,3d5,3o12', 'fb:0.22,120|co:0.54,-200,-60'],
    ['c019', 'Modernia | Marian: Queen', 'ac:1d5,1o13,2o6,3o6|re:1d3,1o8,2o5', 'fb:0.23,20,-10|sc:0.35,0,30|co:0.62,-30,30', 'mg'],
    ['c019_01', 'Modernia | Marian: Queen Last Affection', 'ac:1d3,2o9,4d3,4o7', 'fb:0.24,0,-40|sc:0.6,0,-30|co:0.59,-10,40'],
    ['c986', 'Rapi Red Hood '],
    ['c989', 'Rapi: Red Hood Outdated'],
    ['c990', 'Rapi: Minor'],
    ['c992', 'Rapi: Child'],
    ['c994', 'Rapi: Origin'],
    ['c9019', 'Neon: Child'],
  ],

  'Dazzling Pearl': [
    ['c450', 'Naga', 'ac:2o8|re:2d3'],
    ['c450_01', 'Naga Elegant Date'],
    ['c450_02', 'Naga Last Girlhood', 'ac:1d5,1o15,2o5', 'fb:0.25,0,-70|sc:0.28'],
    ['c450_03', 'Naga Ring Ensemble', 'ac:1d5,3d11,4o1'],
    ['c451', 'Tia', '', 'fb:0.22,0,-10|sc:0.27,0,20'],
    ['c451_01', 'Tia Lovely Date', '', 'fb:0.21'],
    ['c451_02', 'Tia Sweet Chef', 'ac:2d5,3d5,3o30', 'fb:0.21'],
    ['c451_03', 'Tia Sea Lizzie', 'ac:2o8,6o7', 'fb:0.23,0,-40'],
  ],

  'Electric Shock': [
    ['c500', 'Elegg', 'ac:2o15|re:2o8', 'sc:0.25,0,50'],
    ['c501', 'Trony', 're:3o3', 'sc:0.27'],
    ['c501_01', 'Trony Sweet Step', 'ac:2d5'],
    ['c502', 'Elegg: Boom and Shock', 'ac:3o8,4o5|re:1o5,2o5,3o5', 'sc:0.25'],
  ],

  'Exotic': [
    ['c110', 'Crow', 'ac:1d15,1o40|re:2d5,3d2'],
    ['c111', 'Jackal', 'ac:1d3,2d13|re:1d5,3d2,3o14', 'sc:0.27'],
    ['c111_01', 'Jackal Class Troublemaker', 'ac:1d5,3o5,4o8,6d2,7d5'],
    ['c112', 'Viper', 'ac:1d2,3d2,4d5|re:1d5,2d3', 'sc:0,0,50'],
    ['c112_01', 'Viper Toxic Rabbit', 'ac:1d5', 'fb:0.22,-10,-20'],
    ['c112_02', 'Viper Shine of Love', 'ac:4d2', 'fb:0.25,0,-70|sc:0.32,0,70'],
    ['c112_03', 'Viper Punky Street', 'ac:5d8,6d3', 'fb:0.22,0,-10'],
    ['c113', 'E.H.', 'ac:3d3', 'sc:0.25,0,100'],
    ['c113_01', 'E.H. Junkyard Vanguard', 'ac:3o8,7d10'],
    ['c940', 'E.H.: Origin'],
    ['favorite_c112', 'Viper@Favorite', '', 'fb:0.28,60'],
  ],

  'Extrinsic': [
    ['c180', 'Guillotine', 'ac:1d15|re:1d5,2d5', 'sc:0.26,0,35'],
    ['c180_01', 'Guillotine Dark Tracer', 'ac:3d5,3o12', 'fb:0.22,-20,-30'],
    ['c181', 'Maiden', 're:1d5,2d5'],
    ['c181_01', 'Maiden Covert Nurse'],
    ['c181_02', 'Maiden Under the Sun', 'ac:2o8'],
    ['c182', 'Guillotine: Winter Slayer', 'ac:1d10,3d1|re:1d2', 'fb:0.22,70,-30|sc:0.4,0,300'],
    ['c183', 'Maiden: Ice Rose', 'ac:2o6,3o8|re:1o1,3d2', 'fb:0.23|sc:0.3,60,70'],
  ],

  'Four Beasts': [
    ['c560', 'Behemoth'],
    ['c561', 'Ziz'],
    ['c562', 'Leviathan'],
    ['c563', 'Bahamut'],
    ['c996', 'Leviathan: Origin'],
    ['c997', 'Queen | Only One: Beauty'],
  ],

  'Goddess': [
    ['c224', 'Snow White: Innocent Days', '', 'sc:0.37,100,30'],
    ['c225', 'Scarlet: Black Shadow', 'ac:2o8,3o8|re:3d3', 'fb:0.27,0,-110|sc:0.36,80,-80'],
    ['c225_01', 'Scarlet: Black Shadow Longing Flower', 'ac:1d5,1o4,4d5,5d13', 'fb:0.25,0,-40|sc:0.38,0,70'],
    ['c226', 'Rapunzel: Pure Grace', 'ac:1o5,2o8,3o9|re:1o7,2o8', 'sc:0.3'],
    ['c233', 'Dorothy', 'ac:1o5,2o8,4d30,4o32|re:2d2'],
    ['c233_01', 'Dorothy Nostalgia', 'ac:2d10,4d43', 'sc:0.24,0,20'],
    ['c233_02', 'Dorothy Luna Light', 'ac:1d4,3d2,4d3,4o7'],
    ['c233_80', 'Dorothy (CN)', '', 'fb:0.23,0,-30'],
    ['c234', 'Dorothy: Serendipity', 'ac:1o5,5d10,6d5,6o8|re:2d2', 'fb:0.26,0,-10|sc:0.33,0,120'],
    ['c470', 'Red Hood', 'ac:4d13|re:1d3,2d3', 'fb:0.22,0,-10|sc:0.71,900'],
    ['c470_01', 'Red Hood Nonsense Red', '', 'sc:0.25'],
    ['c470_02', 'Red Hood Retro Days', 'ac:1d3,2d3,2o15', 'sc:0.25,-150,60'],
    ['c471', 'Snow White: Heavy Arms', 'ac:1o7,2o5,3o8,4o8,5o5|re:1o3,2o8,3o6', 'fb:0.29,0,-70|sc:0.3,60,60|co:0.5,-60,-55', 'xsr'],
    ['c471_01', 'Snow White: Heavy Arms Lacrimosa', 'ac:1d3,1o10,2o5,5d60', 'fb:0.25,30,8|sc:0.35,0,100|co:0.64,70,-10'],
    ['c472', 'Scarlet: Goddeath', 'ac:1d3,1o4,2o8,3o7|re:1o7,2o6', 'fb:0.24,150,-25|sc:0.26,60,-40|co:0.8', 'ti:0,0.7'],
    ['c473', 'Rapunzel: Sanctuary', 'ac:1o3,2o6,4d3,4o13|re:1d3,1o9', 'fb:0.27,30,-50|sc:0.3,60'],
    ['c474', 'Dorothy: Upgrade', '', 'fb:0.27,0,-110'],
    ['c943', 'Liliweiss'],
    ['c943_01', 'Liliweiss: Queen'],
    ['c966', 'Rapunzel: Pure'],
    ['c9027', 'Dorothy: Heretic'],
  ],

  'Hammer & Drill': [
    ['c490', 'Hammering', '', 'fb:0.23,0,-20'],
    ['c491', 'Drilley'],
  ],

  'Happy Zoo': [
    ['c380', 'Nero', 'ac:3d8|re:2d5', 'fb:0.27|sc:0.28,0,100'],
    ['c381', 'Biscuit', 'ac:1d2,1o11,2o8|re:1d5,3o5,4o2', 'sc:0.25,0,30'],
    ['c381_01', 'Biscuit Spring Puppy', 'ac:1d3,4o5,5o8,7d3'],
    ['c382', 'Leona', 'ac:1d5,1o10,2o7|re:2o8', 'sc:0.28'],
    ['c382_01', 'Leona Zoo Keeper', 'ac:1d5,1o12,2o9'],
  ],

  'Heavy Gram': [
    ['c361', 'T.A.L.O.S', 'ac:1o8,3d5|re:1d3,2o1,3o5,4o6', 'fb:0.23|sc:0.24,0,20'],
    ['c977', 'Kilo'],
  ],

  'Incubator': [
    ['c590', 'Mori', 'ac:1d3,1o10,3o8,4o8,5o8|re:2d3', 'sc:0.42,-320,-350'],
  ],

  'Infinity Rail': [
    ['c070', 'Brid', 'ac:4o8,6d5|re:1d2,2d3', 'sc:0.45,0,-60'],
    ['c070_01', 'Brid Model Worker', 'ac:4o8,6d5|re:1d2,2d3'],
    ['c070_02', 'Brid Black Moon', 'ac:4d2,5d2', 'fb:0,-70'],
    ['c071', 'Soline', 'ac:1d5', 'sc:0.22,0,50'],
    ['c072', 'Diesel', 'ac:2d5|re:2d10,3d3'],
    ['c072_01', 'Diesel Black Sunday', 'ac:2d2', 'fb:0,-30'],
    ['c072_02', 'Diesel Strawberry Flower', 'ac:2d2', 'fb:0,-30'],
    ['c072_04', 'Diesel Midnight Strawberry', 'ac:1d5,2d8', 'fb:0,-50'],
    ['c073', 'Brid: Silent Track', 'ac:1d5,2d15,3d5,4d5|re:1d5', 'sc:0.29,200,200'],
    ['c074', 'Soline: Frost Ticket', 'ac:1d5,1o12,2o7|re:1d5', 'sc:0.4,-400'],
    ['c075', 'Diesel: Winter Sweets', 'ac:2o8,3o9|re:1d8', 'sc:0.25,0,100'],
    ['favorite_c072', 'Diesel@Favorite', '', 'fb:0.3,60,60'],
  ],

  'Inherit': [
    ['c230', 'Harran', 'ac:1d3,1o8,3d25|re:1d5,1o10', 'sc:0.28'],
    ['c230_01', 'Harran Banquet Witch', 'ac:3d3,3o11,4o8', 'fb:0,0,-30'],
    ['c231', 'Isabel', 'ac:2o3,3o8,4o8|re:2d3', 'fb:0.25'],
    ['c231_01', 'Isabel Honeymoon Party', 'ac:1d5,3d5,5d5', 'fb:0.21'],
    ['c232', 'Noah', 'ac:4d3'],
    ['c235', 'Noah: Upgrade', '', 'fb:0.23,0,-30'],
    ['c236', 'Papillon: Upgrade', '', 'fb:0.26,60,-40'],
    ['c908', 'Papillon'],
  ],

  'Liaozhai': [
    ['c8004', 'Ying Ning', '', 'sc:0.23,0,20'],
    ['c8005', 'Hua Pi'],
    ['c8006', 'Ying Ning Fox'],
  ],

  'M.M.R.': [
    ['c290', 'Mana', 'ac:1o1,2o1,4o8|re:1d2', 'sc:0.28,0,50'],
    ['c290_01', 'Mana Drunken Rabbit', 'ac:1d3', 'fb:0,-30'],
    ['c291', 'Ether', 'ac:1d5|re:1d8'],
    ['c973', 'Jien'],
    ['c9032', 'Jien: Child'],
  ],

  'Maid For You': [
    ['c310', 'Ade', 'ac:1d5,2d5|re:2o5', 'sc:0.45,0,150'],
    ['c310_01', 'Ade Maid in Spring', 'ac:1d5'],
    ['c311', 'Cocoa', 'ac:1d5,3d3,4d3|re:1d3,3d3', 'sc:0.9,1200,670'],
    ['c312', 'Soda', 'ac:3o5|re:2o3', 'sc:0.4,0,100'],
    ['c313', 'Privaty: Unkind Maid', 'ac:1d2|re:5d3', 'sc:0.25,0,70'],
    ['c314', 'Soda: Twinkling Bunny', 'ac:1d3|re:2d5,4d5', 'sc:0.24'],
    ['c315', 'Ade: Agent Bunny', 'ac:4d25|re:1d5', 'fb:0.23,0,-20|sc:0.5,0,50'],
    ['c316', 'Velvet', 'ac:2d3,3o5,5d8|re:2d3', 'sc:0.24'],
    ['c316_01', 'Velvet Sensual Rabbit', 'ac:1d5,1o12,3o8,5o1'],
  ],

  'Master Hand': [
    ['c150', 'Julia', 'ac:1d5|re:2d3', 'sc:0.28,0,50'],
    ['c150_01', 'Julia Mild Nocturne', 'ac:1d5'],
    ['c150_02', 'Julia Summer Romance', 'ac:1d5,1o11,3d10'],
    ['favorite_c150', 'Julia@Favorite', '', 'fb:0.28,60,-60'],
  ],

  'Matis': [
    ['c100', 'Laplace', 'ac:1d5,1o8|re:2o8,3o3', 'sc:0.28,0,50'],
    ['c101', 'Drake', 'ac:1d5,1o15|re:1d5,2d3,3d5', 'sc:0.4,-100,80'],
    ['c101_01', 'Drake Villain Racer', 'ac:1o8,2o3', 'fb:0.28,50,20|sc:0.3,0,120'],
    ['c101_02', 'Drake Maid For Vilian', 'ac:1d3,2d3'],
    ['c102', 'Maxwell', 're:2d5,3d3,4d3', 'sc:0.3,-100,170'],
    ['c102_01', 'Maxwell Mechanic White'],
    ['c103', 'Laplace: Ultimate Hero', 'ac:1o8,2o2,3o2,5d45|re:1o1,2o8', 'fb:0,50|sc:0.26,0,60'],
    ['c103_01', 'Laplace: Prototype Hero', 'ac:2o6', 'fb:0.22,0,-20'],
    ['c104', 'Drake: Great Villain', 'ac:3o8,5d3|re:1d3', 'sc:0.28,0,170'],
    ['c105', 'Maxwell: Ordinary Mechanic', 'ac:3d15,5d5,6d5|re:2o6', 'sc:0.28,50,50'],
    ['c105_01', 'Maxwell: Chief Researcher', 'ac:3d5'],
    ['c9029', 'Laplace: Child'],
    ['favorite_c100', 'Laplace@Favorite', '', 'fb:0.3,60,-20'],
    ['favorite_c101', 'Drake@Favorite', 'ac:1d1,1o1,2o5', 'fb:0.28,0,-30'],
  ],

  'Mighty Tools': [
    ['c080', 'Centi', 'ac:1d3,2d3|re:1d6', 'sc:0.34,200,100'],
    ['c080_01', 'Centi Supreme Holiday', 'ac:1d3,2d3,3d3', 'fb:0,-20'],
    ['c080_02', 'Centi Ocean Repair', 'ac:1o5,4d8,5o8', 'fb:0.22,-55'],
    ['c082', 'Liter', 'ac:1d3,2o7|re:1d3,2d3,3d3', 'sc:0.25,0,120'],
    ['c082_01', 'Liter Guardfish', 'ac:1d5,1o15,3d5', 'fb:0,60'],
    ['c082_02', 'Liter Cute Sunflower', 'ac:2o4,3o5,5d3'],
    ['c082_80', 'Liter (CN)'],
    ['favorite_c080', 'Centi@Favorite', '', 'fb:0.25,60,50'],
  ],

  'Nepenthe': [
    ['c240', 'Rumani', 'ac:1d3|re:1d8', 'sc:0.25,60,60'],
    ['c241', 'Epinel', 'ac:2d5|re:1d3', 'sc:0.26,0,60'],
    ['c242', 'Folkwang', 'ac:1d5|re:2d5', 'sc:0.23,0,50'],
    ['c242_01', 'Folkwang Moist Rabbit', 'ac:1d3,1o13,4o5', 'fb:0.23,0,-50'],
  ],

  'Old Tales': [
    ['c510', 'Grave: Abe Nikke', '', 'fb:0.22,0,-40'],
    ['c511', 'Anachiro | Cinderella', 'ac:3o6,6o3,7o5|re:1d3,1o10,2o9', 'fb:0.25,100,0|sc:0.25,0,40|co:0.55,10', 'srl'],
    ['c511_01', 'Anachiro | Cinderella Glass Princess', '', 'fb:0.23,0,20|sc:0.22,0,20'],
    ['c511_02', 'Anachiro | Cinderella Beautiful Me', 'ac:2d6,3d4', 'fb:0.21'],
    ['c511_03', 'Anachiro | Cinderella Glass Curtsy', 'ac:1d5,2d5,3d3', 'fb:0.22,30|sc:0.3,60,120'],
    ['c513', 'Little Mermaid | Siren', 'ac:1o7,3o8', 'sc:0.3'],
    ['c513_01', 'Little Mermaid | Siren Abyss Flower', 'ac:1d3,1o8,3d3,3o8', 'fb:0.28,0,20|sc:0.3,0,-40'],
    ['c513_02', 'Little Mermaid | Siren Beautiful Bubble'],
    ['c513_03', 'Little Mermaid | Siren Shell Princess', 'ac:1o9,3d16,3o15'],
    ['c514', 'Grave', 'ac:3d5|re:2o3,3o3,4o3,5o6', 'sc:0.34,0,100'],
    ['c514_01', 'Grave Beautiful You', 'ac:3d5'],
    ['c515', 'Anachiro | Cinderella: Crystal Wave', 'ac:4o6,6d5|re:2o6,3o3', 'fb:0,50,0|sc:0.37,0,-40'],
    ['c944', 'Anachiro', '', 'fb:0.24,100,-30'],
    ['c979', 'Grave: Abe'],
    ['c980', 'Hansel'],
    ['c981', 'Gretel'],
    ['c982', 'Red Shoes'],
  ],

  'Over the Horizon': [
    ['c530', 'Sky', 'ac:3d8,3o14|re:2d3,4d1', 'sc:0.24,0,140|co:0.65,120,30', 'sr'],
    ['c531', 'Cielo'],
    ['c532', 'Sora', 'ac:1d3,2d1,3d1,4d8,5d1|re:1d3,2d1', 'sc:0.27,0,30'],
    ['c532_01', 'Sora Spring Flight', 'ac:1d5,3d15,5d5,6d5'],
  ],

  'Overseer': [
    ['c440', 'Eyeri'],
    ['c441', 'Avista', 'ac:1d3,2d3,3o9|re:1o3', 'sc:0.29,0,30'],
  ],

  'Pathfinder': [
    ['c480', 'Liveryn'],
    ['c481', 'Fragile'],
  ],

  'Perilous Siege': [
    ['c040', 'D', 'ac:1d3,2o8|re:2d5', 'sc:0.3,0,150'],
    ['c041', 'K', 'ac:3d10,4o8|re:1d3,1o13', 'sc:0.24'],
    ['c041_01', 'K Undercover', 'ac:1d3,2d1'],
    ['c043', 'D: Killer Wife', 'ac:2d3', 'sc:0.24,0,30'],
    ['c043_01', 'D: Killer Wife Secret Party Cleaner', 'ac:1d3,2o3,3o8,4o5'],
    ['c043_02', 'D: Killer Wife Secret Police', 'ac:1d5', 'fb:0.24,20|sc:0.35,0,50'],
  ],

  'Pioneer': [
    ['c220', 'Snow White', 'ac:3o3|re:2d3,3d3', 'fb:0.34,30'],
    ['c220_01', 'Snow White White Knight', 'ac:1o8,2o8', 'fb:0.31,-50'],
    ['c221', 'Rapunzel', 'ac:1o7,2o8|re:2o8', 'fb:0.23,0,-50|sc:0.22,0,30'],
    ['c222', 'Scarlet', 'ac:1d3,3d1,3o11,5o8', 'fb:0.23,0,-10|sc:0.24,0,50'],
    ['c222_01', 'Scarlet Racer\'s High', 'ac:1d3,1o18,3d3,6d3', 'fb:0.25|sc:1.0,0,550'],
    ['c223', 'Nayuta', 'ac:1d3,2o8,3o8,5d8,6d1,7d1,8d3,9d1,10d1|re:1o3,2o5', 'fb:0.225,90,-30|sc:0.36,0,10|co:0.45,-120,30', 'ti:0,0.49,g'],
    ['c223_01', 'Nayuta Wu Wei', 'ac:1d5,1o10,2o8,4o3', 'fb:0.33,0,-100|sc:0.35,80|co:0.46,-120,20'],
    ['c223_02', 'Nayuta Trivisa', 'ac:1d5,1o5', 'fb:0.21|co:0.55,-65,40'],
    ['c227', 'Pinocchio', '', 'fb:0.24'],
    ['c9008', 'Nayuta Clone', '', 'fb:0.22,0,-20'],
  ],

  'Prima Donna': [
    ['c430', 'Noise', 'ac:1d3|re:1d5,2d3,3d3,3o20', 'fb:0,15|sc:1,-180,-330'],
    ['c430_01', 'Noise Cherry Blossom Stage', 'ac:1d3', 'fb:0'],
    ['c430_02', 'Noise Classic Diva', 'ac:1d3,1o13,6d3,7d3,9o8', 'fb:0.24,0,50|sc:0.23,0,50'],
    ['c431', 'Volume', 'ac:1d3,2d5|re:1d3,2d3', 'sc:0.21,0,100'],
    ['c431_01', 'Volume Beat the Gun', 'ac:1o6'],
    ['c432', 'Aria', 'ac:2d5|re:3d3', 'sc:0.24,0,30'],
  ],

  'Protocol': [
    ['c210', 'Exia', 'ac:1d3,3o3|re:3d5', 'sc:0.23,0,50'],
    ['c210_01', 'Exia Joy to the Nerds', 'ac:1d3'],
    ['c210_02', 'Exia Gamer', 'ac:3d5'],
    ['c210_03', 'Exia Hacker Rabbit', 'ac:1d5,3d3,4d5,5d3,6o5'],
    ['c212', 'Novel', 'ac:1d3,2d8', 'sc:0.23,0,50'],
    ['c212_01', 'Novel Penguin Holmes', 'ac:1d3,2d8'],
    ['c212_02', 'Novel Detective Nurse', 'ac:1d2,2d2'],
    ['favorite_c210', 'Exia@Favorite', '', 'fb:0.3'],
  ],

  'Real Kindness': [
    ['c400', 'Guilty', 'ac:3d3|re:1d3,1o13,3d1,4d3,5d1', 'sc:0.33'],
    ['c400_01', 'Guilty Wave of Disbelief', 'ac:3o8,5d3'],
    ['c401', 'Sin', 'ac:3d10|re:2o6', 'sc:0.3,-100,-180'],
    ['c401_01', 'Sin Backstreet Dream', 'ac:4d5'],
    ['c402', 'Quency', 'ac:5d3'],
    ['c403', 'Quency: Escape Queen', 'ac:1o7,2o8', 'fb:0.31,50,-50|sc:0.52,600,10'],
    ['c403_01', 'Quency: Escape Queen Masquerade Swan', 'ac:1d3,2o8', 'fb:0.33,50,-50'],
    ['c404', 'Guilty: Mighty Bunny', 'ac:1o6,4d33,4o28|re:2o6', 'fb:0.25,0,-60|sc:0.25,0,-40'],
    ['c405', 'Sin: Swift Bunny', 'ac:1d3,2d3|re:2d3,2o12', 'fb:0.23,-30,-10|sc:0.35,0,-100'],
  ],

  'Recall & Release': [
    ['c120', 'N102', 'ac:1d30|re:1d5,2d3'],
    ['c121', 'Anne: Miracle Fairy', 'ac:1o5,2o5,3o5,4o8|re:3d3,3o8', 'sc:0.31,0,60'],
  ],

  'Rewind': [
    ['c550', 'Bay', 'ac:1d3,1o7|re:1o8,3o5', 'sc:0.23,0,50'],
    ['c550_01', 'Bay Radiant Rabbit', 'ac:1d3,3d3', 'fb:0.23,0,-25'],
    ['c551', 'Clay', 'ac:1d3,1o15,2o8', 'sc:0.3,0,20'],
    ['c551_01', 'Clay Cheer Up Training', 'ac:1d5,1o15,2o8,4d10', 'fb:0,90'],
    ['favorite_c550', 'Bay@Favorite', 'ac:1o5,4d5,4o10', 'fb:0.29'],
  ],

  'School Circle': [
    ['c390', 'Zwei', 'ac:3d1,4d5,5d5,6d5|re:1d3,2o8', 'fb:0,50|sc:0.24,0,100'],
    ['c390_01', 'Zwei First Festa', 'ac:1d3,5d3', 'fb:0,0'],
    ['c390_02', 'Zwei Spring Stroll', 'ac:1o1,2o5,3o3,4o4,5o8,7d5,7o7', 'fb:0,-10'],
    ['c391', 'Ein', 'ac:1d3,2d3,3d3,4d3,5d5,6d5|re:1d5', 'sc:0.4,180,-50'],
    ['c391_01', 'Ein Handmade Festa', 'ac:1o8,3d5,4d5', 'fb:0.2,-10,20'],
    ['c392', 'Rei', 'ac:1d3,2d3,2o5', 'sc:0.27'],
    ['favorite_c390', 'Zwei@Favorite', 'ac:3d3', 'fb:0.35,30'],
  ],

  'Seraphim': [
    ['c130', 'Mary', 'ac:1d3', 'fb:0.2,0,20|sc:0.27,0,50'],
    ['c130_01', 'Mary Medical Rabbit', 'ac:1d3,3d5', 'fb:0.23,-40,-30'],
    ['c131', 'Pepper', 'ac:1d3,2d5|re:1d10,2d5,3d6', 'sc:0.25,0,140'],
    ['c131_01', 'Pepper Ocean Vitamin', 'ac:1d3,2d10', 'fb:0.22,15,-10'],
    ['c132', 'Mary: Bay Goddess', 'ac:1o8,2o5|re:2d3', 'fb:0.24,0,-45|sc:0.38,0,280'],
  ],

  'Shade': [
    ['c9004', 'Velvet'],
  ],

  'T.T. STAR': [
    ['c600', 'Mint: Star', 'ac:1o1|re:3d3', 'fb:0.22,-15|sc:0.38,60,50'],
    ['c600_01', 'Mint', '', 'fb:0'],
    ['c600_02', 'Mint: Training', '', 'fb:0,15'],
    ['c601', 'Prika: Star', 'ac:1o1,6d7|re:1d3,2d3,3d3', 'fb:0,15|sc:0.7,-300'],
    ['c601_01', 'Prika', 'ac:1o1', 'fb:0'],
    ['c601_02', 'Prika: Training', '', 'fb:0'],
    ['c9021', 'Anis'],
    ['c9021_01', 'Anis: Training', '', 'fb:0,25'],
  ],

  'Talentum': [
    ['c200', 'Rupee', 'ac:1d3', 'sc:0.35,0,120'],
    ['c200_01', 'Rupee Rabbit Deluxe', 'ac:1o3,3d3,3o11', 'fb:0.26,0,30|sc:0.3,0,30'],
    ['c201', 'Yan', 'ac:2o8|re:2d3,4d3', 'fb:0|sc:0.25,60,30'],
    ['c201_01', 'Yan Sunrise Market', 'ac:1d5', 'fb:0,60,10'],
    ['c202', 'Dolla', 'ac:1d8|re:2d3,3d3', 'sc:0.28,60'],
    ['c202_01', 'Dolla Dark Rose',  'ac:1d8'],
    ['c203', 'Rupee: Winter Shopper', 'ac:3d5,4d10', 'fb:0.26,60,100|sc:0.3,0,180'],
  ],

  'The Carronades': [
    ['c060', 'Belorta', 'ac:1d10,2d15|re:1d18'],
    ['c061', 'Mica', 'ac:1d5|re:1d10'],
    ['c062', 'Mica: Snow Buddy', 'ac:2o3,3o4|re:2d5', 'fb:0.23,0,20|sc:0.3,0,20'],
    ['c063', 'Belorta: Pumpkin Witch', 'ac:1d5,1o12,6d3', 'fb:0.22|sc:0.45,30,30']
  ],

  'The Scouts': [
    ['c020', 'Delta', 'ac:1d3,3d3|re:2d3'],
    ['c022', 'Signal', 'ac:1d3,2d5', 'fb:0.25,25,-80|sc:0.25,0,30'],
    ['c022_01', 'Signal Dramatic Chocolate', 'ac:4d5,5d3', 'fb:0.25,0,-80'],
    ['c023', 'Delta: Ninja Thief', 'ac:2d5,3o3|re:2d5', 'fb:0,60|sc:0.28,0,-20|co:0.45,-60,-40', 'mg'],
    ['c023_01', 'Delta: Ninja Thief Undercover Santa', 'ac:2d3,2o10,3o8,5d5', 'fb:0.221,43,-20'],
  ],

  'Triangle': [
    ['c170', 'Privaty', 'ac:2d13|re:2d3', 'sc:0.3,0,250'],
    ['c170_01', 'Privaty Government Grunt', 'ac:2d13'],
    ['c170_02', 'Privaty Banquet Princess', 'ac:2d3,3d3,4d3'],
    ['c170_03', 'Privaty Destined in Blue', 'ac:2d15,4d15'],
    ['c170_04', 'Privaty Sharp Lesson', 'ac:1d3,2d2,3d8,5d10', 'sc:0.27,0,140'],
    ['c171', 'Yulha', 'ac:1o8,3d22|re:2d5', 'sc:0.28,50,50'],
    ['c172', 'Admi', 'ac:4d5,5d3|re:2d5', 'sc:0.27,0,70'],
    ['favorite_c170', 'Privaty@Favorite', '', 'fb:0.23,40,80'],
  ],

  'Underworld Queen': [
    ['c280', 'Rosanna', 'ac:1d3,3d3,3o11|re:3d3', 'sc:0.67,900,-400|co:0.35,-230,30', 'mg'],
    ['c280_01', 'Rosanna Ms. Dangerous', 'ac:1d3,2o9,5d2'],
    ['c280_02', 'Rosanna Veiled Peony', 'ac:1d3,2d3,2o10,4d3,6d3', 'fb:0,90|sc:0.22,60'],
    ['c281', 'Moran', 're:2d3', 'sc:0.6,750,60'],
    ['c281_01', 'Moran Off-Duty Queen', 'ac:4d5', 'fb:0,65'],
    ['c281_02', 'Moran King of Flowers', 'ac:1d3,2o7', 'fb:0.23|sc:0.28,0,30'],
    ['c281_98', 'Moran Darkflower the Shadow Empress'],
    ['c282', 'Sakura', 'ac:1d3,2d3|re:1d3,3o8', 'sc:0.23,30'],
    ['c282_01', 'Sakura Midnight Stealth', 'ac:3d3,7o3,8o8', 'fb:0,40'],
    ['c283', 'Rosanna: Chic Oceon', 'ac:1d3,2d3,4d3,5d8', 'fb:0.28,0,-50|sc:0.38,-80,60'],
    ['c284', 'Sakura: Bloom in Summer', 'ac:1d5,2d1,3d23|re:2d3', 'fb:0.24,40,-43|sc:0.32,10,80'],
    ['favorite_c280', 'Rosanna@Favorite', 'ac:3o8', 'fb:0.3,20,120'],
    ['favorite_c281', 'Moran@Favorite', 'ac:3o3', 'fb:0.28,0,-20'],
  ],

  'Unlimited': [
    ['c190', 'Ludmilla', 'ac:1d5|re:1d3,2d3,3d3,4d1', 'sc:0.25'],
    ['c191', 'Alice', 're:2d3', 'sc:0.33,0,60'],
    ['c191_01', 'Alice Sweet Home', '', 'fb:0.2,-5,15'],
    ['c191_02', 'Alice Märchen Dream', 'ac:3d3,3o18,4o9,5o9,7d5,8d3,8o9', 'fb:0.26,0,30|sc:0.24,10,50'],
    ['c192', 'Tove', 'ac:1d3,2d3|re:1d3', 'sc:0.23,0,60'],
    ['c192_01', 'Tove Baseball Fan', 'ac:2d5,3d15'],
    ['c192_02', 'Tove Sunblaze', 'ac:3d5'],
    ['c193', 'Neve', 'ac:1d5,1o12|re:4d3'],
    ['c194', 'Ludmilla: Winter Owner', 'ac:2d5,3d3,3o10,4o9|re:2d5', 'fb:0,60|sc:0.9,0,100'],
    ['c195', 'Alice: Wonderland Bunny', 'ac:2d3,3d3|re:1d3,2d2', 'sc:0.24,0,-50'],
    ['favorite_c192', 'Tove@Favorite', 'ac:2o8', 'fb:0.3,30,-30'],
  ],

  'Veiled Order': [
    ['c620', 'Snow Crane', 'ac:2d3,3d3,3o13,4o5|re:1d5,2d3', 'sc:0.29,70,80'],
  ],

  'Wardress': [
    ['c160', 'Yuni', 'ac:2d15|re:1d10', 'sc:0.26,0,75'],
    ['c160_01', 'Yuni Pretty In Pink', 'ac:2d15', 'fb:0.21,0,-10'],
    ['c161', 'Mihara', 'ac:2d3|re:2d5,3d3'],
    ['c162', 'Mihara: Bonding Chain', 'ac:1d3,3d8|re:2d3,3o10', 'fb:0.23,0,35|sc:0.28,0,0'],
    ['c162_01', 'Mihara: Bonding Chain Pain Eater', 'ac:2d8,3d5', 'fb:0.26,0,10|sc:0.27,0,60'],
    ['c985', 'Yuni: Punishment'],
  ],

  'White Knight': [
    ['c330', 'Crown', 'ac:1o6|re:1d3,1o10,2o8', 'sc:0.3,0,130'],
    ['c330_01', 'Crown Naked King', 'ac:1o5,2o9', 'fb:0.25,0,-60|sc:0.29,0,70'],
    ['c330_02', 'Crown Glorious Flower', 'ac:5o5,8d3', 'fb:0.22,60'],
    ['c331', 'Chime', 'ac:1d3,1o8,2o8,3o8|re:2d1', 'sc:0.25'],
  ],

  '_AI': [
    ['c370', 'Eternity', '', 'fb:0.22,0,-20'],
    ['c371', 'Endless', '', 'fb:0.22,0,-10'],
    ['c928', 'Einkk', '', 'fb:0.25,60,-30'],
    ['c904', 'Enikk', '', 'fb:0.22,0,-20'],
  ],

  _Ark: [
    ['c610', 'Mekami Shifty', 'ac:3d8,4d3|re:2o5,3o8', 'fb:0,60'],
    ['c905', 'Rian', '', 'fb:0,30'],
    ['c907', 'Shifty', 'ac:1d20,1o35,5d3', 'fb:0,20|sc:0.42,0,200'],
    ['c907_01', 'Shifty_old'],
    ['c9041', 'Maria'],
  ],

  _CEO: [
    ['c900', 'Ingrid'],
    ['c901', 'Syuen', 'ac:1d10,2d5,3d9', 'sc:0.3,0,30'],
    ['c902', 'Mustang', '', 'fb:0.23,30,-50'],
    ['c902_01', 'Mustang (CN)', '', 'fb:0,30'],
    ['c9022', 'Mustang: Origin'],
    ['c9023', 'Mustang: Hanson'],
    ['c9030', 'Enme'],
    ['c9031', 'Syuen: Child'],
  ],

  _Commander: [
    ['c903', 'Andersen'],
    ['c903_01', 'Andersen Soaked', '', 'fb:0,30'],
    ['c914', 'Burningum'],
    ['c939', 'Doban'],
    ['c942', 'Andersen: Commander'],
    ['c942_01', 'Andersen: Commander Age'],
    ['c961', 'Oswald'],
    ['c961_01', 'Oswald Casual'],
  ],

  _Eden: [
    ['c925', 'Johan'],
    ['c929', 'Cecil'],
  ],

  _Heretic: [
    ['c013', 'Modernia: Maria-n', 're:1d3,2d2', 'sc:0.25,0,60'],
    ['c260', 'Modernia', 'ac:1d3,2d38|re:1o5,2o8,3o8', 'sc:0.23,30,-10'],
    ['c260_01', 'Modernia First Affection', 'ac:2d3', 'fb:0.23,0,35|sc:0.21'],
    ['c260_02', 'Modernia Second Affection', 'ac:2o8,3o6', 'fb:0.22,0,10|sc:0.34,30,160'],
    ['c260_80', 'Modernia (CN)'],
    ['c261', 'Nihilister', 'ac:2o9,3o5|re:2o5,4o3', 'sc:0.4,0,-60'],
    ['c262', 'Liberalio', 'ac:1o6,2o5,3o7|re:1o5', 'fb:0.33,0,30|sc:0.26,60,100'],
    ['c262_01', 'Liberalio Dreaming Lake', 'ac:1d3,1o8,2o5,4o8', 'fb:0.23,30,60'],
    ['c263', 'Indivilia', '', 'fb:0.23,30,-20'],
    ['c9009', 'Nihilister Hood'],
    ['c9014', 'Mass Produced Heretic'],
    ['c9017', 'Altruia', '', 'fb:0.23,0,-30'],
    ['c9025', 'Egovista'],
    ['c9042', 'Bernoullia', '', 'fb:0.23,0,-20'],
  ],

  _Melee: [
    ['c965', 'Scarlet'],
    ['c971', 'Rose'],
    ['c971_01', 'Rose: Mirror'],
    ['c974', 'zMelee'],
    ['c974_01', 'zMelee 2'],
  ],

  _Npc: [
    ['c482', 'Logey'],
    ['c934', 'Angelina'],
    ['c935', 'Joseph'],
    ['c941', 'Pinne'],
    ['c960', 'Freesia: Child'],
    ['c970', 'Lumi'],
    ['c983', 'Nadia'],
    ['c991', 'D.E.E.P'],
    ['c9001', 'Spirit Pinne'],
    ['c9002', 'Nora'],
    ['c9003', 'Mrs. Miss'],
    ['c9006', 'Deipara'],
    ['c9016', 'V.T.C. Priestess'],
    ['c9018', 'Princess'],
    ['c9020', 'Freesia: Star'],
    ['c9020_01', 'Freesia'],
    ['c9024', 'Yoyo'],
    ['c9026', 'Amy'],
    ['c9028', 'Hope'],
    ['c9045', 'Sephie'],
    ['c9043', 'npc ?'],
  ],

  _Other: [
    ['c250', 'Mass Produced: Red'],
    ['c251', 'Mass Produced: Blue'],
    ['c252', 'Mass Produced: Orange'],
    ['c253', 'Mass Produced: Green'],
    ['c254', 'Mass Produced: Purple'],
    ['c255', 'Mass Produced: White'],
    ['c300', 'Replace: Soldier EG'],
    ['c301', 'Replace: Soldier FA'],
    ['c302', 'Replace: Product 08'],
    ['c303', 'Replace: Product 12'],
    ['c304', 'Replace: iDoll Flower'],
    ['c305', 'Replace: iDoll Ocean'],
    ['c306', 'Replace: Soldier OW'],
    ['c307', 'Replace: Product 23'],
    ['c308', 'Replace: iDoll Sun'],
    ['c910', 'Hologram'],
    ['c910_01', 'Hologram: Sweet Johnny'],
    ['c911', 'Faceless Gentlemen'],
    ['c912', 'Faceless Lady'],
    ['c915', 'Robot: Raptillion'],
    ['c916', 'Faceless NPC 01'],
    ['c917', 'Faceless NPC 02'],
    ['c918', 'Faceless NPC 03'],
    ['c919', 'Faceless NPC 04'],
    ['c920', 'Faceless NPC 05'],
    ['c921', 'Faceless NPC 06'],
    ['c922', 'Faceless NPC 07'],
    ['c923', 'Faceless NPC 08'],
    ['c924', 'Faceless NPC 09'],
    ['c930', 'Animal: Beatrice'],
    ['c931', 'Robot: Roam'],
    ['c931_01', 'Robot: Com'],
    ['c932', 'Animal: Bolt Junior'],
    ['c933', 'Animal: Bolt'],
    ['c936', 'Animal: Max'],
    ['c937', 'Animal: Booboo'],
    ['c945', 'Robot: Katie'],
    ['c946', 'Animal: Ruru'],
    ['c947', 'Faceless NPC 10'],
    ['c948', 'Faceless NPC 11'],
    ['c951', 'Faceless NPC 12'],
    ['c952', 'Faceless NPC 13'],
    ['c962', 'Replace: Product 12 B-0006'],
    ['c963', 'Replace: Product 12 C-1002'],
    ['c964', 'Replace: Product 12 6000-D'],
    ['c967', 'Spirit: Lumi'],
    ['c968', 'Spirit: Lua'],
    ['c969', 'Spirit: Lena'],
    ['c975', 'Animal: Timi'],
    ['c976', 'Hologram: T.Rony'],
    ['c988', 'Faceless Chloe - Village Guardian'],
    ['c993', 'Robot: Mecha Shifty'],
    ['c9000', 'Ghost Alfred'],
    ['c9000_01', 'Ghost Neaty'],
    ['c9000_02', 'Ghost Sizzly'],
    ['c9000_03', 'Ghost Fixy'],
    ['c9000_05', 'Ghost Detaily'],
    ['c9000_06', 'Ghost Sellsy'],
    ['c9000_07', 'Ghost'],
    ['c9015', 'Faceless NPC 14'],
    ['c9034', 'Penguin No.1'],
    ['c9035', 'Penguin No.2'],
    ['c9036', 'Penguin No.3'],
    ['c9037', 'Penguin No.4'],
    ['c9044', 'npc ?'],
    ['azxservicetime_1', 'AZX: Soline 1'],
    ['azxservicetime_2', 'AZX: Soline 2'],
    ['azxservicetime_4', 'AZX: Diesel 1'],
    ['azxservicetime_5', 'AZX: Diesel 2'],
    ['azxservicetime_7', 'AZX: Brid 1'],
    ['azxservicetime_8', 'AZX: Brid 2'],
  ],

  '__Chibi': [
    ['ce009_char_01', 'Smol: Queen'],
    ['ce009_char_02', 'Smol: Yukiko'],
    ['ce009_char_03', 'Smol: igis'],
    ['ce009_enemy_ade', 'Smol: Ade'],
    ['ce009_enemy_delta', 'Smol: Delta'],
    ['ce009_enemy_miranda', 'Smol: Miranda'],
    ['ce009_enemy_phantom', 'Smol: Phantom'],
    ['ce009_enemy_poli', 'Smol: Poli'],
    ['ce009_enemy_quency', 'Smol: Quency'],
    ['mpd_c034', 'mpd Quiry', '', 'fb:0,30'],
    ['mpd_c280_02', 'mpd Rosanna', '', 'fb:0,30'],
    ['mpd_c522', 'mpd Bready', '', 'fb:0.26,-200'],
    ['smol_ade', 'Smol: Ade'],
    ['smol_anchor', 'Smol: Anchor'],
    ['smol_anchor_pirate', 'Smol: Anchor Pirate'],
    ['smol_bolt', 'Smol: Bolt'],
    ['smol_emilia', 'Smol: Emilia'],
    ['smol_frima', 'Smol: Frima'],
    ['smol_helm', 'Smol: Helm'],
    ['smol_liter', 'Smol: Liter'],
    ['smol_mary', 'Smol: Mary'],
    ['smol_mast', 'Smol: Mast'],
    ['smol_mast_pirate', 'Smol: Mast Pirate'],
    ['smol_mpriv', 'Smol: Maid Privaty'],
    ['smol_pepper', 'Smol: Pepper'],
    ['smol_ram', 'Smol: Ram'],
    ['smol_rapi', 'Smol: Rapi'],
    ['smol_rem', 'Smol: Rem'],
    ['smol_sin_pirate', 'Smol: Sin Pirate'],
    ['smol_yan', 'Smol: Yan'],
    ['tcr_monster_ade', 'Smol: Ade', '', 'fb:0,30'],
    ['tcr_monster_alice', 'Smol: Alice', '', 'fb:0,150'],
    ['tcr_monster_blanc', 'Smol: Blanc', '', 'fb:0,60'],
    ['tcr_monster_exia', 'Smol: Exia', '', 'fb:0,30'],
    ['tcr_monster_milk', 'Smol: Milk', '', 'fb:0,-30'],
    ['tcr_monster_noir', 'Smol: Noir', '', 'fb:0,60'],
    ['tcr_monster_folkwang', 'Smol: Folkwang', '', 'fb:0,70'],
    ['tcr_monster_normal_1', 'Smol: Mob 1', '', 'fb:0,40'],
    ['tcr_monster_normal_2', 'Smol: Mob 2', '', 'fb:0,40'],
    ['tcr_monster_normal_3', 'Smol: Mob 3', '', 'fb:0,40'],
    ['tcr_monster_normal_4', 'Smol: Mob 4', '', 'fb:0,40'],
    ['tcr_monster_normal_5', 'Smol: Mob 5', '', 'fb:0,40'],
    ['tcr_monster_soda', 'Smol: Soda', '', 'fb:0,60'],
    ['tts_c017_02', 'tts Anis'],
    ['tts_c322', 'tts Marciana'],
    ['tts_c450_03', 'tts Naga'],
    ['tts_c451_03', 'tts Tia'],
    ['tts_c600', 'tts Mint'],
    ['tts_c601', 'tts Prika'],
    ['tts_c850', 'tts EVE'],
    ['tts_c851', 'tts Raven'],
    ['tts_c852', 'tts Lily'],
  ],

  '__Collab Airborne Squad': [
    ['c850', 'EVE'],
    ['c850_01', 'EVE Keyhole Dress'],
    ['c850_02', 'EVE Neurolink Suit'],
    ['c850_03', 'EVE Skin Suit', '', 'fb:0.25'],
    ['c851', 'Raven Keyhole Dress'],
    ['c851_01', 'Raven Planet Diving Suit (6th) V2'],
    ['c851_02', 'Raven Midsummer Alice'],
    ['c852', 'Lily'],
    ['c853', 'Adam'],
    ['c998', 'Hermin'],
  ],

  '__Collab B.S.T.': [
    ['c840', 'Ada'],
    ['c840_01', 'Ada Seperate Ways'],
    ['c840_02', 'Ada Dress'],
    ['c841', 'Jill'],
    ['c841_01', 'Jill Classic'],
    ['c841_02', 'Jill Battle Suit'],
    ['c842', 'Claire'],
  ],

  '__Collab Café LycoReco': [
    ['c860', 'Chisato'],
    ['c860_01', 'Chisato DA Training Wear (First)'],
    ['c860_02', 'Chisato Red Spark Guitar'],
    ['c861', 'Takina'],
    ['c861_01', 'Takina DA Training Wear (Second)'],
    ['c861_02', 'Takina Blue Pulse Bass'],
    ['c862', 'Kurumi'],
    ['c9010', 'Jane'],
    ['c9011', 'Rain'],
  ],

  '__Collab Devil Hunter': [
    ['c800', 'Makima'],
    ['c800_01', 'Makima Coat Off'],
    ['c801', 'Power'],
    ['c802', 'Himeno'],
    ['c803', 'Denji'],
    ['c803_01', 'Denji Chainsaw Man'],
    ['c804', 'Aki Hayakawa'],
  ],

  "__Collab Emilia's Faction": [
    ['c820', 'Rem'],
    ['c820_01', 'Rem Handy Maid'],
    ['c820_02', 'Rem Pure Blossom'],
    ['c821', 'Emilia'],
    ['c821_01', 'Emilia Clumsy Maid'],
    ['c821_02', 'Emilia Spring Breeze'],
    ['c822', 'Ram'],
  ],

  '__Collab NERV': [
    ['c830', 'Asuka Shikinami'],
    ['c830_01', 'Asuka Shikinami School Uniform'],
    ['c830_02', 'Asuka Shikinami Cynical Street'],
    ['c830_03', 'Asuka Shikinami Test Plugsuit'],
    ['c831', 'Rei Ayanami'],
    ['c831_01', 'Rei Ayanami School Uniform'],
    ['c831_02', 'Rei Ayanami Peaceful Vacation'],
    ['c832', 'Mari Makinami'],
    ['c832_01', 'Mari Makinami School Uniform'],
    ['c832_02', 'Mari Makinami Leisure Travel'],
    ['c832_03', 'Mari Makinami Final Battle'],
    ['c832_04', 'Mari Makinami Mystery Muse'],
    ['c833', 'Misato Katsuragi'],
  ],

  '__Collab Persona': [
    ['c870', 'Queen | Makoto', 'ac:1d3,1o8,3d3|re:1d5,2d3', 'sc:0.35,0,70'],
    ['c870_01', 'Queen | Makoto Shujin Academy Student Council President', 'ac:1d3,1o8,3d3'],
    ['c870_02', 'Queen | Makoto Queen\'s Pajamas (Ver. NIKKE Collabo)', 'ac:1d8,2d5,3d12'],
    ['c871', 'Yukiko', 'ac:2o8', 'fb:0,0,15|sc:0.17,-40,40'],
    ['c871_01', 'Yukiko Amagi Inn Kimono', 'ac:2o8'],
    ['c871_02', 'Yukiko Winter Roomwear (Ver. NIKKE Collabo)', 'ac:1d10,2d1,3d15', 'fb:0,-50'],
    ['c872', 'Aigis', 'ac:1d3,1o7,3o7|re:1d2,1o13,2o5', 'fb:0,0,20|sc:0.24,-100'],
    ['c9038', '_Teddie'],
    ['c9039', '_Mona'],
    ['c9040', '_Morgana'],
  ],

  '__Collab WILLE': [
    ['c834', 'Rei Ayanami Tentative Name'],
    ['c834_01', 'Rei Ayanami Miss Lookalike from Village-3'],
    ['c834_02', 'Rei Ayanami Soul Connect'],
    ['c835', 'Asuka Shikinami WILLE'],
    ['c835_01', 'Asuka Shikinami Final Battle'],
    ["c835_02", "Asuka Shikinami Ocean's Lament"],
    ['c836', 'Sakura Suzuhara'],
  ],

  '__Collab YoRHa': [
    ['c810', '2B'],
    ['c810_01', '2B Metamorphic Damage'],
    ['c810_02', '2B YoRHa Uniform 1'],
    ['c810_03', '2B Unofficial Waterfront Gear 1'],
    ['c811', 'A2'],
    ['c811_01', 'A2 Metamorphic Damage'],
    ['c811_02', 'A2 YoRHa Uniform Prototype'],
    ['c811_03', 'A2 Unofficial Waterfront Gear Prototype'],
    ['c812', 'Pascal'],
    ['c813', '9S'],
  ],

  '__Event': [
    ['nocallerid', 'No Caller ID'],
    ['hightechtoy', 'Hightech Toy'],
    ['miraclesnow', 'Miracle Snow'],
    ['brandnewyear', 'Brand New Year'],
    ['doutsider', 'D Outsider'],
    ['maidinvalentine', 'Maid in Valentine'],
    ['bowwowparadise', 'Bow Wow Paradise'],
    ['cherryblossom', 'Cherry Blossom'],
    ['ltk', 'License to Kill'],
    ['whitememory1', 'White Memory 1'],
    ['whitememory2', 'White Memory 2'],
    ['777', 'Bunny x 777'],
    ['queensorder', 'Queen\'s Order'],
    ['bluewaterisland', 'Blue Water Island'],
    ['nyanyaparadise', 'Nya Nya Paradise'],
    ['goldenship', 'Golden Ship'],
    ['seayouagain', 'Sea, You Again'],
    ['outerautomata', 'OuteR: Automata'],
    ['schooloflock', 'School Of Lock'],
    ['dazzlingcupid_tia', 'Dazzling Cupid: Tia'],
    ['dazzlingcupid_naga', 'Dazzling Cupid: Naga'],
    ['acpufreeze', 'A.C.P.U.! FREEZE!'],
    ['redash1', 'RED ASH 1'],
    ['redash2', 'RED ASH 2'],
    ['alonesurvivor', 'Alone Survivor'],
    ['neverland', 'Neverland'],
    ['newyearnewsword', 'New Year New Sword'],
    ['lionheart', 'Lion Heart'],
    ['dirtybackyard', 'Dirty Backyard'],
    ['perfectmaid', 'Perfect Maid'],
    ['boomsday', 'BOOM\'s DAY'],
    ['killthelord', 'Kill The Lord'],
    ['recipeforyou', 'Re:Cipe For You'],
    ['piratecafe', 'Pirate Cafe'],
    ['onemoretime', 'One More Time'],
    ['lastkingdom', 'Last Kingdom'],
    ['darkhero', 'D.ARK HERO'],
    ['goldencoinrush', 'Golden Coin Rush'],
    ['claymore', 'Claymore!'],
    ['aegisthediver', 'Aegis the Diver'],
    ['beautyfullshot', 'Beauty Full Shot'],
    ['juveniledays', 'Juvenile Days'],
    ['colorless', 'Color Less'],
    ['jinxplayer', 'Jinx Player'],
    ['phantomthief', 'Phantom Thief Detective'],
    ['lifeagain', 'Life Again'],
    ['oldtales', 'Old Tales', '', 'fb:0.52'],
    ['secretgarden', 'Secret Garden'],
    ['icedragonsaga', 'Ice Dragon Saga'],
    ['footstepwalkrun', 'Footstep, Walk, Run'],
    ['wisdomspring', 'Wisdom Spring'],
    ['romanticvalentine', 'Romantic Valentine'],
    ['evangelion', 'Evangelion'],
    ['forrest', 'For Rest'],
    ['newflavor', 'New Flavor'],
    ['trueflavor', 'True Flavor'],
    ['unbreakablesphere', 'Unbreakable Sphere'],
    ['arcanearchive', 'Arcana Archive'],
    ['lordforjustice', 'Lord, for Justice'],
    ['memoriesteller_1', 'Memories Teller 1'],
    ['memoriesteller_2', 'Memories Teller 2'],
    ['overthehorizon', 'Over the Horizon'],
    ['boomtheghost', 'Boom the Ghost!'],
    ['secondquest1', 'Evangelion: Second Quest 1'],
    ['secondquest2', 'Evangelion: Second Quest 2'],
    ['absolute', 'Absolute'],
    ['coinsinrush', 'Coins In Rush'],
    ['rebornevil', 'Reborn Evil'],
    ['goninjathief', 'Go! Ninja Thief'],
    ['blankticket', 'Blank Ticket'],
    ['terminusticket', 'Terminus Ticket'],
    ['azxservicetime_3', 'Terminus Ticket AZX: Soline'],
    ['azxservicetime_6', 'Terminus Ticket AZX: Diesel'],
    ['azxservicetime_9', 'Terminus Ticket AZX: Brid'],
    ['arkguardian', 'Ark Guardian'],
    ['sineditor', 'Sin Editor'],
    ['fatalmaid', 'Fatal Maid'],
    ['liecauserecoil', 'Lie Cause Recoil'],
    ['enterheaven', 'Enter Heaven'],
    ['twoxtwo1', '2x2 Love 1'],
    ['twoxtwo2', '2x2 Love 2'],
    ['goodworld', 'Good World'],
    ['staranis', 'Star Anis', '', 'fb:0.35,100'],
    ['bsideidol', 'B-side Idol'],
    ['bitterspice', 'Bitter Spice'],
    ['arkranger', 'Ark Ranger'],
    ['projectmatis', 'Project Matis'],
    ['greatvillainunion', 'Great Villain Union', '', 'fb:0.29,0,80'],
    ['coinrushshowdown', 'Coin Rush Showdown', '', 'fb:0.29,100'],
    ['littlewitchtrick', 'Little Witch Trick', '', 'fb:0.32'],
    ['marian_01', 'MARIA-n 1', '', 'fb:0.4,-60,-20'],
    ['marian_16_3', 'MARIA-n 2'],
    ['fadingaffection_01', 'MARIA-n 3'],
    ['skyontherock', 'Sky on the Rock', '', 'fb:0.26,0,-10'],
    ['acpuhohoholdit_01', 'A.C.P.U.! HO HO HOLD IT! 1', '', 'fb:0.26,0,-10'],
    ['acpuhohoholdit_03_kiri', 'A.C.P.U.! HO HO HOLD IT! Kiri', '', 'fb:0.26,0,-10'],
    ['acpuhohoholdit_03_rosanna', 'A.C.P.U.! HO HO HOLD IT! Rosanna', '', 'fb:0.26,0,-10'],
    ['acpuhohoholdit_09', 'A.C.P.U.! HO HO HOLD IT! 2', '', 'fb:0.4,120,-10'],
    ['acpuhohoholdit_title1', 'A.C.P.U.! HO HO HOLD IT! title 1', '', 'fb:0.23,-170,40'],
  ],

  '__Story': [
    ['story0001', 'Story 00-01'],
    ['story0001_2', 'Story 00-01 no filter'],
    ['story0002', 'Story 00-02'],
    ['story0002_2', 'Story 00-02 no filter'],
    ['story0003', 'Story 00-03'],
    ['story0201', 'Story 02-01'],
    ['story0401', 'Story 04-01'],
    ['story0401_2', 'Story 04-02'],
    ['story0401_3', 'Story 04-02 (CN)'],
    ['story0405', 'Story 04-05'],
    ['story0702', 'Story 07-02'],
    ['story1201', 'Story 12-01'],
    ['story1302', 'Story 13-02'],
    ['story1303', 'Story 13-03'],
    ['story1401', 'Story 14-01'],
    ['story1403', 'Story 14-03'],
    ['story1405', 'Story 14-05'],
    ['story1501', 'Story 15-01'],
    ['story1902', 'Story 19-01'],
    ['story2002', 'Story 20-01'],
    ['story2101', 'Story 21-01'],
    ['story2201', 'Story 22-01'],
    ['story2202', 'Story 22-02'],
    ['story2206', 'Story 22-06'],
    ['story2501', 'Story 25-01'],
    ['story2602', 'Story 26-02'],
  ],

  '__z': [
    ['bba001', 'Boss: Mother Whale'],
    ['bbg001', 'Boss: Harvester'],
    ['bbg002', 'Boss: Chatterbox'],
    ['bbg003', 'Boss: Blacksmith'],
    ['c9005', 'Predator'],
    ['c9005_01', 'Predator: leader'],
    ['eba001', 'Boss: Storm Bringer'],  
    ['eba003', 'Boss: Gatekeeper Blue'],
    ['eba003_green', 'Boss: Gatekeeper Green'],
    ['eba003_hsta', 'Boss: Gatekeeper Red'],
    ['ebg001', 'Boss: Land Eater'],
    ['ebg002', 'Boss: Material H'],
    ['mba002', 'Boss: Nihilister'],
    ['mbg001', 'Boss: Alteisen'],
    ['mbg002', 'Boss: Grave Digger'],
    ['mbg004', 'Boss: Modernia'],
    ['mbg004_appearance', 'Boss: Modernia Intro'],
  ],
}

//share voice
const voiceGroupOverrides = {
  'c010': ['c010_01', 'c010_02', 'c010_03'],
  'c011': ['c011_01'],
  'c016': ['c016_03'],
  'c018': ['c018_01'],
  'c022': ['c022_01'],
  'c023': ['c023_01'],
  'c030': ['c030_01', 'c030_02'],
  'c032': ['c032_01'],
  'c041': ['c041_01'],
  'c043': ['c043_01'],
  'c070': ['c070_01', 'c070_02'],
  'c072': ['c072_01', 'c072_02', 'c072_04'],
  'c080': ['c080_01', 'c080_02'],
  'c090': ['c090_02'],
  'c093': ['c093_01'],
  'c095': ['c095_01'],
  'c102': ['c102_01'],
  'c105': ['c105_01'],
  'c111': ['c111_01'],
  'c112': ['c112_01'],
  'c140': ['c140_01', 'c140_02'],
  'c141': ['c141_01'],
  'c142': ['c142_01'],
  'c150': ['c150_01', 'c150_02'],
  'c160': ['c160_01'],
  'c170': ['c170_01', 'c170_02', 'c170_03'],
  'c180': ['c180_01'],
  'c181': ['c181_01', 'c181_02'],
  'c192': ['c192_01'],
  'c201': ['c201_01'],
  'c202': ['c202_01'],
  'c210': ['c210_02', 'c210_03'],
  'c212': ['c212_01', 'c212_02'],
  'c242': ['c242_01'],
  'c271': ['c271_01', 'c271_02'],
  'c280': ['c280_01'],
  'c282': ['c282_01'],
  'c281': ['c281_01'],
  'c310': ['c310_01'],
  'c316': ['c316_01'],
  'c350': ['c350_01', 'c350_old'],
  'c352': ['c352_01'],
  'c355': ['c355_01'],
  'c381': ['c381_01'],
  'c390': ['c390_01', 'c390_02'],
  'c382': ['c382_01'],
  'c411': ['c411_01'],
  'c412': ['c412_01'],
  'c430': ['c430_01'],
  'c431': ['c431_01'],
  'c450': ['c450_01', 'c450_03'],
  'c451': ['c451_01', 'c451_02'],
  'c501': ['c501_01'],
  'c511': ['c511_02'],
  'c513': ['c513_02'],
  'c521': ['c521_01'],
  'c532': ['c532_01'],
  'c551': ['c551_01'],
  'c851': ['c851_01'], 
  'c870': ['c870_01', 'c870_02'],
  'c871': ['c871_01', 'c871_02'],
}

//click motion especially for sub model
const specialClickAnimations = {
  'c011': ['expression_0'],
  'c016_01': ['expression_1'],
  'c227': ['smile'],
  'c235': ['surprise'],
  'c236': ['surprise'],
  'c263': ['surprise'],
  'c281_98': ['angry'],
  'c282_01': ['expression_1'],
  'c290': ['expression_0'],
  'c310': ['expression_0'],
  'c371': ['angry'],
  'c412_01': ['expression_0'],
  'c440': ['shy'],
  'c472': ['expression_0'],
  'c474': ['go_2'],
  'c480': ['special'],
  'c481': ['shy'],
  'c490': ['smile'],
  'c491': ['angry'],
  'c513_03': ['expression_0'],
  'c531': ['delight'],
  'c560': ['special'],
  'c561': ['delight'],
  'c562': ['special'],
  'c563': ['etc'],
  'c570_99': ['think'],
  'c571': ['pain'],
  'c572': ['angry'],
  'c600_02': ['bad'],
  'c601_02': ['angry'],
  'c900': ['angry'],
  'c902': ['good'],
  'c902_01': ['delight'],
  'c903': ['delight'],
  'c903_01': ['good'],
  'c904': ['delight'],
  'c905': ['special'],
  'c907_01': ['no'],
  'c914': ['think'],
  'c925': ['no'],
  'c928': ['angry'],
  'c929': ['surprise'],
  'c939': ['delight'],
  'c940': ['sad'],
  'c942': ['angry'],
  'c942_01': ['surprise'],
  'c943': ['surprise'],
  'c944': ['special_02'],
  'c961': ['angry'],
  'c961_01': ['pain'],
  'c966': ['pain_02'],
  'c971_01': ['delight'],
  'c973': ['smile'],
  'c977': ['surprise'],
  'c979': ['delight'],
  'c980': ['angry'],
  'c981': ['angry'],
  'c982': ['special'],
  'c985': ['delight'],
  'c989': ['special'],
  'c990': ['sad'],
  'c992': ['angry'],
  'c994': ['angry_02'],
  'c996': ['special_02'],
  'c997': ['angry'],
  'c9003': ['worry'],
  'c9004': ['good'],
  'c9008': ['special_02'],
  'c9009': ['angry2'],
  'c9017': ['sad'],
  'c9018': ['delight'],
  'c9019': ['delight'],
  'c9021': ['pain'],
  'c9021_01': ['rage'],
  'c9022': ['good'],
  'c9023': ['pain'],
  'c9024': ['delight'],
  'c9025': ['delight'],
  'c9027': ['angry'],
  'c9028': ['special'],
  'c9029': ['delight'],
  'c9030': ['delight'],
  'c9031': ['pain'],
  'c9032': ['smile'],
  'c9038': ['special'],
  'c9039': ['special'],
  'c9041': ['worry'],
  'c9042': ['smile'],
  'c9043': ['angry'],
  'c9045': ['sad'],
  'ce009_char_01': ['down_move'],
  'ce009_char_02': ['down_move'],
  'ce009_char_03': ['down_move'],
  'ce009_enemy_ade': ['down_move'],
  'ce009_enemy_delta': ['down_move'],
  'ce009_enemy_miranda': ['down_move'],
  'ce009_enemy_phantom': ['down_move'],
  'ce009_enemy_poli': ['down_move'],
  'ce009_enemy_quency': ['down_move'],
  'favorite_c080': ['expression_0'],
  'favorite_c140': ['expression_0_all'],
  'favorite_c170': ['expression_0'],
  'favorite_c280': ['expression_0'],
  'favorite_c281': ['expression_00'],
  'favorite_c390': ['expression_0'],
  'favorite_c411': ['expression_0'],
  'favorite_c580': ['expression_0'],
  'mpd_c034': ['turn_around_special'],
  'mpd_c280_02': ['turn_around_special'],
  'mpd_c522': ['turn_around_special'],
  'tcr_monster_ade': ['die'],
  'tcr_monster_alice': ['jump_loop'],
  'tcr_monster_blanc': ['die'],
  'tcr_monster_exia': ['stop'],
  'tcr_monster_milk': ['stop'],
  'tcr_monster_noir': ['die'],
  'tcr_monster_folkwang': ['die'],
  'tcr_monster_normal_1': ['die'],
  'tcr_monster_normal_2': ['die'],
  'tcr_monster_normal_3': ['die'],
  'tcr_monster_normal_4': ['die'],
  'tcr_monster_normal_5': ['die'],
  'tcr_monster_soda': ['moveback'],
}

//chara have foreground and background
const charactersWithFgBgOverlays = [
  'c019_01', 'c034',
  'c103', 'c105', 'c017_01', 'c017_02', 
  'c223_02', 'c262_01', 'c280_02',
  'c441', 'c450_03', 'c451_03', 'c471_01',
  'c511_03', 'c513_03', 'c515', 'c580_01', 'c582_01',
  'c600', 'c601',
  'c870_02', 'c871', 'c871_01', 'c871_02', 'c872',
  'acpuhohoholdit_title1',
]

const overlayLayerConfig = {
  'acpuhohoholdit_title1': {
    bg: { scale: 1, offsetX: 0, offsetY: 10, zIndex: 0 },
  },
}

const imageOverlayConfig = {
  'acpuhohoholdit_title1': [
    { image: '1.png', scale: 1.1, offsetX: 20, offsetY: 0, zIndex: 1 },
    { image: '2.png', scale: 1.05, offsetX: 9, offsetY: 0, zIndex: -1 },
  ],
}

//skillcut click if other than skillcut_all, skillcut_0, skillcut_1, skill_cut, skillcut
const skillcutConfig = {
  c015: {animations: ['skillcut_2']},
  c016: {animations: ['skillcut_2']},
  c016_03: {animations: ['skillcut_2']},
  c019_01: {animations: ['skillcut_01']},
  c073: {animations: ['skillcut_2']},
  c094: {animations: ['skillcut_2_OFF_MOVE_BIG']},
  c094_01: {animations: ['skillcut_2_OFF_MOVE_BIG']},
  c191_02: {animations: ['skillcut_2']},
  c223_01: {animations: ['skillcut_2']},
  c231: {animations: ['skill_01']},
  c231_01: {animations: ['skill_01']},
  c234: {animations: ['skillcut_2']},
  c282: {animations: ['skillcut_01']},
  c282_01: {animations: ['skillcut_01']},
  c331: {animations: ['skillcut_2']},
  c403: {animations: ['skillcut_01']},
  c403_01: {animations: ['skillcut_01']},
  c411: {animations: ['skillcut_2']},
  c411_01: {animations: ['skillcut_2']},
  c532: {animations: ['skillcut_1_all']},
  c532_01: {animations: ['skillcut_1_all']},
  c580_01: {animations: ['skillcut_2']},
}

//cover mode skin other than default
export const characterSkins = {
  c094: 'part_1',
  c094_01: 'part_1',
  c220: 'weapon_1',
  c220_01: 'weapon_1',
  c223: 'part_1',
  c223_01: 'part_1',
  c223_02: 'part_1',
  c233: 'part_1',
  c471: 'part_2',
  c471_01: 'part_2',
  c570: 'part_0',
}

//fullbody mode skin other than acc
export const characterFullbodySkins = {
  c260: 'default',
}

// Character default idle animations - FULLBODY MODE ONLY
// Only affects FB (fullbody) pose. Aim, cover, and skillcut modes have separate animation pipelines.
export const characterDefaultAnimations = {
  mbg004_appearance: 'mbg004_appearance',
  c472: 'idle_02',
  c474: 'idle_2',
  c943_01: 'etc',
  c944: 'special_02',
  c994: 'idle_02', 
  c996: 'idle_02',
  c9008: 'idle_02',
  favorite_c080: 'idle',
  favorite_c140: 'idle_all',
  favorite_c170: 'idle',
  favorite_c280: 'idle',
  favorite_c281: 'idle',
  favorite_c390: 'idle',
  favorite_c411: 'idle',
  favorite_c580: 'idle',
  ce009_char_01: 'down_idle',
  ce009_char_02: 'down_idle',
  ce009_char_03: 'down_idle',
  ce009_enemy_ade: 'down_idle',
  ce009_enemy_delta: 'down_idle',
  ce009_enemy_miranda: 'down_idle',
  ce009_enemy_phantom: 'down_idle',
  ce009_enemy_poli: 'down_idle',
  ce009_enemy_quency: 'down_idle',
  mpd_c034: 'turn_around',
  mpd_c280_02: 'turn_around',
  mpd_c522: 'turn_around',
  smol_rem: 'idle_front',
  smol_ram: 'idle_front',
  smol_emilia: 'idle_front',
  smol_mast_pirate: 'idle_front',
  smol_anchor_pirate: 'idle_front',
  smol_sin_pirate: 'idle_front',
  tcr_monster_ade: 'move',
  tcr_monster_alice: 'jump_fall',
  tcr_monster_blanc: 'move',
  tcr_monster_exia: 'move',
  tcr_monster_milk: 'move',
  tcr_monster_noir: 'move',
  tcr_monster_folkwang: 'move',
  tcr_monster_normal_1: 'move',
  tcr_monster_normal_2: 'move',
  tcr_monster_normal_3: 'move',
  tcr_monster_normal_4: 'move',
  tcr_monster_normal_5: 'move',
  tcr_monster_soda: 'move',
  tts_c017_02: 'pose_idle',
  tts_c322: 'pose_idle',
  tts_c450_03: 'pose_idle',
  tts_c451_03: 'pose_idle',
  tts_c600: 'pose_idle',
  tts_c601: 'pose_idle',
  tts_c850: 'pose_idle',
  tts_c851: 'pose_idle',
  tts_c852: 'pose_idle',
}

//skillcut special default motion other than "idle"
const skillcutAnimationOverrides = {
  'c010': 'Idle',
  'c010_01': 'Idle',
  'c010_02': 'Idle',
  'c010_03': 'Idle',
  'c022': 'Idle',
  'c022_01': 'Idle',
  'c030': 'Idle',
  'c030_01': 'Idle',
  'c030_02': 'Idle',
  'c030_03': 'Idle',
  'c073': 'idle_2',
  'c094': 'idle_2',
  'c094_01': 'idle_2',
  'c191_02': 'idle_2',
  'c225': 'idle_all',
  'c234': 'idle_2',
  'c315': 'idle_1',
  'c471': 'idle_all',
  'c513_03': 'idle_all',
  'c532': 'idle_all',
  'c532_01': 'idle_all',
  'c570': 'idle_0',
  'c570_99': 'idle_0',
  'c582': 'idle_0',
  'c582_01': 'idle_0',
  'c583': 'idle_all',
  'c871': 'idle_0',
  'c871_01': 'idle_0',
  'c871_02': 'idle_0',
}

//{ motion, clickTrigger, layer} >>fullBody dun need charaIdle but skillcut does
const charactersWithDualLayer = {
  'favorite_c080': {
    layers: [
      { idle: 'bg_idle', skillcut: 'bg_expression', zIndex: 0 }
    ]
  },
  'favorite_c170': {
    layers: [
      { idle: 'bg_idle', skillcut: '', zIndex: 0 }
    ]
  },
  'favorite_c280': {
    layers: [
      { idle: 'bg_idle', skillcut: '', zIndex: 0 }
    ]
  },
  'favorite_c281': {
    layers: [
      { idle: 'bg_idle', skillcut: 'bg_expression_0', zIndex: 0 }
    ]
  },
  'favorite_c411': {
    layers: [
      { idle: 'bg_idle', skillcut: 'bg_expression_0', zIndex: 0 }
    ]
  },
  'favorite_c580': {
    layers: [
      { idle: 'bg_idle', skillcut: '', zIndex: 0 }
    ]
  },
  'c015': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c016': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_3', zIndex: 1000 },
    ]
  },
  'c016_03': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_3', zIndex: 1000 },
    ]
  },
  'c017_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle2', skillcut: 'skillcut_2', zIndex: 0 },
    ]
  },
  'c023': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c023_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c063': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle', skillcut: 'bg_skillcut_1', zIndex: 1000 },
    ]
  },
  'c073': {
    layers: [
      { idle: 'idle_2', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  }, 
  'c093': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },  
  'c093_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c094': {
    layers: [
      { idle: 'idle_1', skillcut: 'skillcut_1_OFF', zIndex: 0 },
      { idle: 'idle_2', skillcut: 'skillcut_2_OFF_MOVE_BIG', zIndex: 1 },
      { idle: 'idle_3', skillcut: 'skillcut_3_OFF', zIndex: 1000 }
    ]
  },
  'c094_01': {
    layers: [
      { idle: 'idle_1', skillcut: 'skillcut_1_OFF', zIndex: 0 },
      { idle: 'idle_2', skillcut: 'skillcut_2_OFF_MOVE_BIG', zIndex: 1 },
      { idle: 'idle_3', skillcut: 'skillcut_3_OFF', zIndex: 1000 },
    ]
  },
  'c103': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'bg_idle', skillcut: 'bg_skillcut_1', zIndex: 0 },
    ]
  },
  'c103_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'bg_idle', skillcut: 'bg_skillcut_1', zIndex: 0 },
    ]
  },
  'c105': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c105_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c170_04': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'bg_idle', skillcut: 'bg_skillcut_1', zIndex: 0 },
    ]
  },
  'c191_02': {
    layers: [
      { idle: 'idle_2', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c200': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'skillcut_2', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c223_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_3', zIndex: 1000 },
    ]
  },
  'c234': {
    layers: [
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle_2', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c262': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_0', zIndex: 0 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 1 },
    ]
  },
  'c262_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle2', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c281_02': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c315': {
    layers: [
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle_2', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c331': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c411': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_3', zIndex: 1000 },
    ]
  },
  'c411_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_3', zIndex: 1000 },
    ]
  },
  'c470_02': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle2', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c473': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle1', skillcut: 'skillcut_2', zIndex: 1000 },
    ]
  },
  'c513_01': {
    layers: [
      { idle: 'idle', skillcut: 'skill_cut', zIndex: 1 },
      { idle: 'idle_bg', skillcut: 'skill_cut_bg', zIndex: 0 }
    ]
  }, 
  'c570': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: '', zIndex: 0 },
    ]
  },
  'c570_99': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: '', zIndex: 0 },
    ]
  },
  'c580_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
      { idle: 'idle2', skillcut: 'skillcut_3', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1000 },
    ]
  },
  'c582': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c582_01': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c590': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 0 },
    ]
  },
  'c620': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c870': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c870_01': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c870_02': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 0 },
      { idle: 'idle', skillcut: 'skillcut_2', zIndex: 1 },
    ]
  },
  'c871': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c871_01': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c871_02': {
    layers: [
      { idle: 'idle_0', skillcut: 'skillcut_0', zIndex: 1 },
      { idle: 'idle_1', skillcut: 'skillcut_1', zIndex: 0 },
    ]
  },
  'c872': {
    layers: [
      { idle: 'idle', skillcut: 'skillcut_1', zIndex: 1 },
      { idle: 'bg_idle', skillcut: 'bg_skillcut_1', zIndex: 0 },
    ]
  },
}

// fix chara freeze motion bug for skip aim_fire_hair
const skipBonusAnimationCharacters = [
  'c023',
  'c023_01',
  'c270_01',
]

const l2dData = convertL2dData(l2dGroups)

// Deep copy zoom settings to prevent variants from sharing references
const deepCopyZoom = (zoom) => {
  if (!zoom) return undefined
  const copy = {}
  for (const [pose, config] of Object.entries(zoom)) {
    copy[pose] = { ...config }
  }
  return copy
}

const customZoomSettings = Object.fromEntries(l2dData.filter(c => c.zoom).map(c => [c.id, deepCopyZoom(c.zoom)]))

//action overlap or delay
const actionSoundConfig = {}
l2dData.forEach(char => {
  if (char.ac) {
    const config = {}
    // Parse string format: "1d3,3d6" -> { 1: { delay: 3 }, 3: { delay: 6 } }
    char.ac.split(',').forEach(item => {
      const match = item.match(/(\d+)([do])(\d+)/)
      if (match) {
        const [, actionId, type, value] = match
        if (!config[actionId]) config[actionId] = {}
        if (type === 'd') config[actionId].delay = parseInt(value)
        if (type === 'o') config[actionId].overlap = parseInt(value)
      }
    })
    actionSoundConfig[char.id] = config
  }
})

//reload overlap or delay
const reloadSoundConfig = {}
l2dData.forEach(char => {
  if (char.re) {
    const config = {}
    // Parse string format: "1o1,2o8" -> { 1: { overlap: 1 }, 2: { overlap: 8 } }
    char.re.split(',').forEach(item => {
      const match = item.match(/(\d+)([do])(\d+)/)
      if (match) {
        const [, actionId, type, value] = match
        if (!config[actionId]) config[actionId] = {}
        if (type === 'd') config[actionId].delay = parseInt(value)
        if (type === 'o') config[actionId].overlap = parseInt(value)
      }
    })
    reloadSoundConfig[char.id] = config
  }
})

export const charactersWithoutAimAndCover = []

const setCustomZoom = (characterId, canvas, transformScale, currentPose) => {
  // Get the zoom settings for this character
  let characterSettings = customZoomSettings[characterId]
  
  // If variant doesn't have settings, try base character ONLY for skillcut
  if (!characterSettings && characterId.includes('_') && currentPose === 'skillcut') {
    const baseCharacterId = characterId.split('_')[0]
    characterSettings = customZoomSettings[baseCharacterId]
  }
  
  if (!characterSettings) {
    if (canvas) {
      canvas.dataset.baseLeft = ''
      canvas.dataset.baseTop = ''
    }
    return transformScale
  }

  // Handle new format: { fb: {...}, sc: {...}, a: {...}, co: {...}, c: {...} }
  let settings
  if (characterSettings.fb || characterSettings.sc || characterSettings.a || characterSettings.c || characterSettings.co) {
    // New format with pose-specific settings
    let poseKey = currentPose
    // Map pose names to short keys (prefer 'co' over 'c' for cover)
    if (currentPose === 'skillcut') poseKey = 'sc'
    else if (currentPose === 'aim') poseKey = 'a'
    else if (currentPose === 'cover') poseKey = 'co'  // Use 'co', not 'c'
    
    settings = characterSettings[poseKey] || characterSettings[currentPose === 'cover' ? 'c' : poseKey]  // Fallback to 'c' if 'co' not found
  } else {
    // Old format: direct settings (assumed to be fullbody)
    settings = characterSettings
  }

  if (!settings) {
    if (canvas) {
      canvas.dataset.baseLeft = ''
      canvas.dataset.baseTop = ''
    }
    return transformScale
  }

  transformScale = settings.zoom * 1.4

  if (canvas) {
    canvas.style.transform = 'scale(' + transformScale + ')'

    if (!canvas.dataset.baseLeft) {
      canvas.dataset.baseLeft = canvas.style.left || '0px'
      canvas.dataset.baseTop = canvas.style.top || '0px'
    }

    const baseLeft = parseInt(canvas.dataset.baseLeft.replaceAll('px', '')) || 0
    const baseTop = parseInt(canvas.dataset.baseTop.replaceAll('px', '')) || 0

    canvas.style.left = (baseLeft + (settings.offsetX || 0)) + 'px'
    canvas.style.top = (baseTop + (settings.offsetY || 0)) + 'px'
  }

  return transformScale
}

// Since voices are now in public/assets, we need to build the voice map differently
// We'll generate URLs dynamically for each character based on the known structure
const voiceMap = {}

// Helper function to generate voice URLs dynamically
// Attempts to detect naming patterns by checking files in the voice folder
const generateVoiceUrls = (voiceFolderId) => {
  const normal = []
  const cover = []
  const skillcut = []
  
  // Normal voices: Lobby/Touch naming
  // Format: {id}_Lobby_Touch_1-3.ogg, {id}_Lobby_Touch_Love_1-3.ogg
  for (let i = 1; i <= 3; i++) {
    normal.push(`/assets/l2d/${voiceFolderId}/voice/${voiceFolderId}_Lobby_Touch_${i}.ogg`)
    normal.push(`/assets/l2d/${voiceFolderId}/voice/${voiceFolderId}_Lobby_Touch_Love_${i}.ogg`)
  }
  
  // Cover/aim pose voices: Reload naming
  // Format: {id}_Reload_1-6.ogg
  for (let i = 1; i <= 6; i++) {
    cover.push(`/assets/l2d/${voiceFolderId}/voice/${voiceFolderId}_Reload_${i}.ogg`)
  }
  
  // Skillcut voices - primary and cutscene
  skillcut.push(`/assets/l2d/${voiceFolderId}/voice/${voiceFolderId}_Ult_Skill_1.ogg`)
  skillcut.push(`/assets/l2d/${voiceFolderId}/voice/${voiceFolderId}_ult_cutscene.ogg`)
  
  return { normal, cover, skillcut }
}

// Build voiceMap from l2dData with dynamic URL construction
l2dData.forEach((character) => {
  const characterId = character.id
  
  // Check if this character is in a voice group override
  let voiceFolderId = characterId
  for (const [baseId, variants] of Object.entries(voiceGroupOverrides)) {
    if (Array.isArray(variants) && variants.includes(characterId)) {
      voiceFolderId = baseId
      break
    }
  }
  
  // Generate voice URLs for this character
  const voices = generateVoiceUrls(voiceFolderId)
  voiceMap[characterId] = {
    normal: voices.normal,
    cover: voices.cover,
    skillcut: voices.skillcut
  }
})

export { voiceMap, voiceGroupOverrides, setCustomZoom, customZoomSettings, specialClickAnimations, actionSoundConfig, reloadSoundConfig, charactersWithFgBgOverlays, overlayLayerConfig, imageOverlayConfig, charactersWithDualLayer, skillcutAnimationOverrides, skillcutConfig, skipBonusAnimationCharacters }
export default l2dData