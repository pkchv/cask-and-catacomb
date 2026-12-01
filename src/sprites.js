// Each character defines one pixel. Dots and omitted trailing rows are transparent.
export const SPRITES = {};

export function buildAllSprites() {
  function sprite(id, palette, rows, height = 16) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = height;
    const context = canvas.getContext('2d');
    rows.forEach((row, y) => {
      for (let x = 0; x < canvas.width; x++) {
        const color = palette[row[x]];
        if (!color) continue;
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    });
    SPRITES[id] = canvas;
  }

  const player = {
    o: '#15101c', s: '#f0c49b', e: '#1b1424', h: '#5a3822',
    c: '#3d5875', d: '#253548', b: '#87542b', g: '#e0a94c', l: '#4c3224'
  };
  sprite('player0', player, [
    '.....oooooo.....', '....ohhhhhho....', '...ohssssssho...', '...osesssseso...',
    '...osssssssso...', '....oossssoo....', '...ooccccccoo...', '..oocccggcccoo..',
    '..ooccccccccoo..', '...oobbbbbboo...', '...ooddddddoo...', '...oodd..ddoo...',
    '...ooll..lloo...', '...ooo....ooo...'
  ]);
  sprite('player1', player, [
    '................', '.....oooooo.....', '....ohhhhhho....', '...ohssssssho...',
    '...osesssseso...', '...osssssssso...', '....oossssoo....', '...ooccccccoo...',
    '..oocccggcccoo..', '..ooccccccccoo..', '...oobbbbbboo...', '...ooddddddoo...',
    '..oollo..oollo..', '..oooo....oooo..'
  ]);

  sprite('gear_helmet', { o: '#14101c', m: '#8c96a8', l: '#cfd8e8', r: '#d93d4b' }, [
    '......rrrr......', '.....orrrro.....', '....oommmmoo....', '...ommllllmmo...',
    '...ommooommmo...', '...ommooommmo...', '....oommmmoo....'
  ]);
  sprite('gear_hood', { o: '#120d1a', p: '#3d2a52', d: '#211530', e: '#100a14', g: '#5ef2ff' }, [
    '.....oooooo.....', '....oppppppo....', '...opppddpppo...', '...opdeeeedpo...',
    '...opdeggedpo...', '...oopddddpoo...', '....oooooooo....'
  ]);
  sprite('gear_hat', { o: '#140f1c', p: '#4a2b69', g: '#ffd152' }, [
    '.......oo.......', '......oppo......', '.....oppppo.....', '.....oppppo.....',
    '....opggggpo....', '..ooppppppppoo..', '.oppppppppppppo.', '..oooooooooooo..'
  ]);
  sprite('gear_crown', {
    o: '#140c0a', g: '#e8b838', l: '#fff2a6', d: '#9c6818', r: '#d9263e', c: '#6be8ff'
  }, [
    '................', '..oo...oo...oo..', '.olgo.olgo.olgo.', '.oggo.oggo.oggo.',
    '.ogggoogggooggo.', '.oggggrrrrggggo.', '.ogcgggrrgggcgo.', '.odggggggggggdo.',
    '.oddddddddddddo.', '..oooooooooooo..'
  ]);
  sprite('shoe_hazmat', { o: '#14120e', y: '#f5cc2e', d: '#b58d14', k: '#222026', s: '#47454f' }, [
    '................', '................', '..oooo....oooo..', '.oyyyyo..oyyyyo.',
    '.oykkyo..oykkyo.', '.oyyyyo..oyyyyo.', '.oyddyo..oyddyo.', '.oyyyyo..oyyyyo.',
    '.oyyyyyo.oyyyyyo', '.oyddyyo.oyddyyo', '.okkkkko.okkkkko', '.ossssso.ossssso',
    '..ooooo...ooooo.'
  ]);
  sprite('shoe_jordans', { o: '#120d14', r: '#e62e3d', d: '#9c1925', w: '#f5f7fa', k: '#1e1c24' }, [
    '................', '................', '..oooo....oooo..', '.orrrro..orrrro.',
    '.orkkro..orkkro.', '.orwwro..orwwro.', '.orrrro..orrrro.', '.orrwwro.orrwwro',
    '.odrrwro.odrrwro', '.owwwwwo.owwwwwo', '.orrrrro.orrrrro', '..ooooo...ooooo.'
  ]);
  sprite('shoe_rollers', { o: '#11101a', p: '#5c3c92', c: '#48f5ff', w: '#e8edf5', y: '#ffd84d', k: '#2b2836' }, [
    '................', '................', '..oooo....oooo..', '.oppppo..oppppo.',
    '.opccpo..opccpo.', '.oppppo..oppppo.', '.opwwppo.opwwppo', '.okkkkko.okkkkko',
    '.oyokoyo.oyokoyo', '.oo.o.oo.oo.o.oo', '................'
  ]);
  sprite('shoe_nokia3310', { o: '#0d1018', n: '#24344d', s: '#98a6b5', g: '#8fd175', d: '#4f7a42', k: '#d8e0e8' }, [
    '................', '..oooo....oooo..', '.onnnno..onnnno.', '.onsnno..onsnno.',
    '.onggno..onggno.', '.ondgno..ondgno.', '.onsnno..onsnno.', '.onkknno.onkknno',
    '.onkkknno.nkkkno', '.onnnnnno.nnnnno', '..oooooo..ooooo.'
  ]);
  sprite('item_lamp', { o: '#161018', b: '#c48a3b', y: '#ffd859', w: '#fffbe0' }, [
    '......oooo......', '.....obbbbo.....', '......obbo......', '....oobbbboo....',
    '...obyyyyyybo...', '...obyywwyybo...', '...obyywwyybo...', '...obyyyyyybo...',
    '....oobbbboo....', '.....obbbbo.....', '......oooo......'
  ]);

  sprite('wpn_sword', { o: '#14101a', l: '#e2ebf5', m: '#94a6ba', g: '#e8b648', b: '#754624' }, [
    '............oo..', '...........ollo.', '..........ollmo.', '.........ollmo..',
    '........ollmo...', '.......ollmo....', '......ollmo.....', '....ooolmo......',
    '...oggggo.......', '....ooggo.......', '...obboo........', '..obbo..........',
    '..ooo...........'
  ]);
  sprite('wpn_katana', { o: '#12101a', w: '#ffffff', m: '#a8d0eb', g: '#f2c14e', r: '#b5283a' }, [
    '.............oo.', '............owo.', '...........owmo.', '..........owmo..',
    '.........owmo...', '........owmo....', '.......owmo.....', '......owmo......',
    '.....owmo.......', '....oggo........', '...orro.........', '..orro..........',
    '.orro...........', '..oo............'
  ]);
  sprite('wpn_flame', { o: '#1c0d10', y: '#fff078', f: '#ff8a24', r: '#e02f2f', g: '#d99a32', b: '#5c2c16' }, [
    '...........yyo..', '..........yffyo.', '.........yfrfyo.', '........yfrfyo..',
    '.......yfrfyo...', '......yfrfyo....', '.....yfrfyo.....', '....ooffoo......',
    '...oggggo.......', '....ooggo.......', '...obboo........', '..obbo..........',
    '..ooo...........'
  ]);
  sprite('wpn_bow', { o: '#140e1c', b: '#945d31', c: '#6ef4ff' }, [
    '.....oooo.......', '....obbbbo......', '...obbo..co.....', '..obbo....co....',
    '..obo..cc..co...', '..obo.cccc.co...', '..obo..cc..co...', '..obbo....co....',
    '...obbo..co.....', '....obbbbo......', '.....oooo.......'
  ]);
  sprite('wpn_colt', { o: '#14101a', m: '#8c99ab', g: '#e8b34a', b: '#784422' }, [
    '................', '................', '................', '....oooooooooo..',
    '...ommmggggmmmo.', '...ommmggggmmmo.', '...oommmmmmooo..', '....obbo..oo....',
    '...obbo.........', '...obbo.........', '...ooo..........'
  ]);
  sprite('wpn_laser', { o: '#0e1320', s: '#7d8fa6', c: '#33f5ff', w: '#ffffff' }, [
    '................', '................', '................', '..ooooooooooooo.',
    '.ossscccwccsssco', '.ossccccwccsssco', '..oooossssssooo.', '...osso...oo....',
    '..osso..........', '..ooo...........'
  ]);

  const iron = { o: '#141213', m: '#7d8282', l: '#c4c5b7', b: '#63432e', g: '#ac8c50', r: '#823e34' };
  sprite('wpn_icehammer', {
    o: '#0b1524', w: '#f0feff', c: '#7aefff', b: '#2ea3d4',
    d: '#184b73', m: '#5a6978', h: '#6e4c36', g: '#a9e7ff'
  }, [
    '........oo..oo..', '.......owcoocwo.', '......owwccccwbo', '.....owwccbbcbbo',
    '.....owccbbdbddo', '......ocbbddmdo.', '.......ooddmmo..', '........omhho...',
    '.......ohho.....', '......ohho......', '.....ohho.......', '....ohho........',
    '...ohho.........', '..oggo..........', '..ooo...........'
  ]);
  sprite('wpn_mudmud', { o: '#1a110b', m: '#8c5a32', l: '#b88252', d: '#52321b', g: '#6b4c2e', s: '#d6b485' }, [
    '..........oooo..', '.........olmmmo.', '........olmmmddo', '.......olmmmdmgo',
    '......olmmmddgo.', '.....olmmmdggo..', '....olmmmdggo...', '....ommmddoo....',
    '.....omddo......', '....osddo.......', '...osddo........', '..osddo.........',
    '..ommo..........', '...oo...........'
  ]);
  sprite('wpn_vampire', { o: '#14080e', r: '#e63956', d: '#8f162e', w: '#ffc2cf', k: '#2b202b', g: '#c99b49' }, [
    '.............oo.', '............owo.', '...........owro.', '..........owrdo.',
    '.........owrdo..', '........owrdo...', '.......owrdo....', '.....oowrdo.....',
    '....okkrkko.....', '...ok.oggo.o....', '......okko......', '.....okko.......',
    '....orro........', '.....oo.........'
  ]);
  sprite('wpn_ghostraffe', {
    o: '#292218', y: '#e6d27a', l: '#f7f0b2', b: '#8f5d2c',
    g: '#c5e8c8', e: '#54ff9f', d: '#b59748'
  }, [
    '.........b..b...', '.........y..y...', '........oyyyyoo.', '.......oylyyeyyo',
    '.......oyyylyyyl', '........obyyddoo', '........oyyo....', '.......oybo.....',
    '......oyyo......', '.....obyo.......', '....oyyo........', '...oybg.........',
    '..oggg..........', '.og.g...........'
  ]);
  sprite('wpn_crossbow', iron, [
    '................', '..........oo....', '.........omlo...', '....oo..omlo....',
    '...obbooglo.....', '...obbbglo......', '....obglo.......', '.....glo........',
    '....globbbo.....', '...glo.obbbo....', '..olo...obbo....', '..oo.....oo.....',
    '................'
  ]);
  sprite('wpn_frost', { ...iron, c: '#89b4bd', w: '#d6e4df', d: '#3b626c' }, [
    '...........co...', '..........cwco..', '.........ocddco.', '..........oddo..',
    '.........oggo...', '........obbo....', '.......obbo.....', '......obbo......',
    '.....obbo.......', '....obbo........', '...obbo.........', '..obbo..........',
    '.obbo...........', '..oo............'
  ]);

  const grave = { o: '#111211', m: '#74766c', l: '#bbbaa1', b: '#4f3e2c', r: '#752d29', e: '#d1a67b', s: '#aa9578' };
  sprite('en_arbalist', grave, [
    '.....oooooo.....', '....ommmmmmo....', '...omllllllmo...', '...ollooolllo...',
    '...olslllsllo...', '....oolllloo....', '..ooobbbbbbooo..', '..olobbrbbbolo..',
    '...obbbbbbbbo...', '..ommmmmmmmmmo..', '..oolllllllloo..', '...obbb..bbbo...',
    '...omm....mmo...', '...ooo....ooo...'
  ]);
  sprite('en_spitter', { o: '#14160e', g: '#626b38', l: '#9eaa62', d: '#343b21', r: '#b47b43', w: '#c5bd8b' }, [
    '................', '......oooo......', '....ooggggoo....', '...oggrggrggo...',
    '..oggggwwggggo..', '..oggwwoowwggo..', '.ooggggddggggoo.', 'oggggddddddggggo',
    'olggddddddddgglo', '.ollggggggggllo.', 'oogggoo..oogggoo', '.ooo........ooo.'
  ]);
  sprite('en_wraith', { o: '#111515', c: '#7e908a', l: '#b5c6ba', d: '#354341', w: '#d0c8a5' }, [
    '.....oooooo.....', '....occcccco....', '...occlllccco...', '...ocdooodcco...',
    '...ocdwdwdcco...', '....ocdddcco....', '..oooccccccooo..', '.occcddddddccco.',
    '.occcddddddccco.', '..occddddddcco..', '...ocddddddco...', '...occcddccco...',
    '....occdcco.....', '.....occco......', '......o.o.......'
  ]);
  sprite('en_cultist', { o: '#130c0b', r: '#5e2826', l: '#91473a', d: '#2c1719', g: '#ad8f53', e: '#d8bb7e' }, [
    '.......oo.......', '......orro......', '.....orllro.....', '....orllllro....',
    '...orrrddrrro...', '...ordeooedro...', '....oorddroo....', '..ooorrrrrrooo..',
    '.olrorrggrrorlo.', '.oooorrggrroooo.', '....orrddrro....', '...orrrddrrro...',
    '..orrrrddrrrro..', '..oooooooooooo..'
  ]);

  const cats = [
    '................', '................', '...oo......oo...', '..oppo....oppo..',
    '..occcooooccco..', '..occcccccccco..', '..oceccccccceo..', '..occccppcccco..',
    '...occcccccco...', '...occccccccoco.', '..occccccccccoo.', '..occcccccccco..',
    '...occo..occo...', '...ooo....ooo...'
  ];
  sprite('cat_orange', { o: '#1c1218', c: '#f2994a', p: '#ffbfd2', e: '#1d1424' }, cats);
  sprite('cat_tux', { o: '#0e0b14', c: '#2e2b3b', p: '#ffffff', e: '#69ff94' }, cats);
  sprite('barkeep', { o: '#140f1a', b: '#784828', s: '#f2c79d', e: '#1c1322', w: '#efe6d5', g: '#e0a94c', r: '#7d2834', d: '#362621' }, [
    '.....oooooo.....', '....obbbbbbo....', '...obssssssbo...', '...osesssseso...',
    '...osbbssbbso...', '....oobbbboo....', '...oowwwwwwoo...', '..oowwggggwwoo..',
    '..oowwwwwwwwoo..', '...oorrrrrroo...', '...oorrrrrroo...', '...oodd..ddoo...',
    '....oo....oo....'
  ]);

  sprite('merchant_vampire', {
    o: '#0c0610', h: '#1c1526', p: '#ede4f0', r: '#b81d38',
    d: '#590d1e', g: '#e6b84c', w: '#ffffff', c: '#3b1526'
  }, [
    '.....oooooo.....', '....ohhhhhho....', '...ohppppppbo...', '...oprpppprpo...',
    '...opppwwpppo...', '..roooppppooor..', '.orrrggggggrrro.', '.orrrddddddrrro.',
    '.orrrddggddrrro.', '.orrrddddddrrro.', '..orrdd..ddrro..', '..orrd....drro..',
    '...ooo....ooo...'
  ]);

  sprite('en_thief', { o: '#100c17', d: '#2f293d', s: '#e8bc96', e: '#ffef70', r: '#b52437', g: '#ffd147' }, [
    '.....oooooo.....', '....oddddddo....', '...odssssssdo...', '...odeeeeeedo...',
    '...odrrrrrrdo...', '....ooddddoo....', '...ooddddddoo...', '..oooddggddooo..',
    '..osooddddooso..', '...ooddddddoo...', '...oodd..ddoo...', '...ooo....ooo...'
  ]);
  const bat = { o: '#100917', p: '#5c2f6e', b: '#382045', r: '#ff3b52', w: '#ffffff' };
  sprite('en_bat0', bat, [
    '................', '................', 'oo............oo', 'oppo..oooo..oppo',
    'opppoobbbboopppo', '.oppobbrrbboopo.', '..ooobbbbbbooo..', '....obwbbwbo....',
    '.....obbbbo.....', '......oooo......'
  ]);
  sprite('en_bat1', bat, [
    '................', '................', '......oooo......', '.....obbbbo.....',
    '....obbrrbbo....', '..ooobbbbbbooo..', '.oppobwbbwboopo.', 'opppoobbbboopppo',
    'oppo..oooo..oppo', 'oo............oo'
  ]);
  sprite('en_skeleton', { o: '#120e1a', w: '#e6e1d3' }, [
    '.....oooooo.....', '....owwwwwwo....', '...owwwwwwwwo...', '...owoowwoowo...',
    '...owwwwwwwwo...', '....owowowwo....', '.....oooooo.....', '...oowwwwwwoo...',
    '..owoowwwwoowo..', '..ow..owwo..wo..', '......owwo......', '.....ow..wo.....',
    '....ow....wo....', '....oo....oo....'
  ]);
  sprite('en_zombie', { o: '#101410', g: '#6ba859', d: '#3c6334', r: '#ff4242', b: '#524034' }, [
    '.....oooooo.....', '....oggggggo....', '...oggggggggo...', '...ogrrggrrgo...',
    '...oggggggggo...', '....oogddgoo....', '..ooobbbbbbooo..', '.oggobbbbbboggo.',
    '.ooo.obbbbo.ooo.', '.....oddddo.....', '....odd..ddo....', '....odd..ddo....',
    '....ooo..ooo....'
  ]);
  sprite('en_sludge', { o: '#0c1f12', l: '#6eff54', g: '#25b840', w: '#e6ff99' }, [
    '................', '................', '......oooo......', '....oolllloo....',
    '...ollllllllo...', '..ollwwllwwllo..', '..olloolloollo..', '.olllllgglllllo.',
    '.ollggllllggllo.', '.olgggggggggglo.', 'oolggggggggggloo', 'oooggggggggggooo',
    '.oooooooooooooo.'
  ]);
  sprite('en_wolf', { o: '#12101a', g: '#7a8091', d: '#4f5566', w: '#e6ebf5', r: '#ffd23f' }, [
    '................', '................', '..oo......oo....', '.oggo....oggo...',
    '.ogggoooogggo...', '.ogggrgggrgggo..', '..oggggggggggo..', '..ooggwwwwggo...',
    '...ogggggggggoo.', '..oggggggggggggo', '..ogggddddgggggo', '..ogg......ggo..',
    '..ooo......ooo..'
  ]);
  sprite('en_knight', { o: '#12101a', m: '#7c899e', l: '#cad4e6', g: '#d99a36', r: '#c92c3e' }, [
    '......rrrr......', '.....orrrro.....', '....oommmmoo....', '...ommllllmmo...',
    '...ommooommmo...', '....oommmmoo....', '..ooommmmmmooo..', '.ogggmmggmmlllo.',
    '.ogggmmmmmmlllo.', '.ogggmmmmmmlllo.', '..ooomm..mmooo..', '....omm..mmo....',
    '....ooo..ooo....'
  ]);
  sprite('en_mummy', { o: '#171310', t: '#dfd1a7', d: '#9c8c65', c: '#6eff9e' }, [
    '.....oooooo.....', '....otttttto....', '...otddttddto...', '...otccttccto...',
    '...otttttttto...', '....ootddtoo....', '..ooottttttooo..', '.ottotdttdtotto.',
    '.ooo.otttto.ooo.', '.....otddto.....', '....ott..tto....', '....otd..dto....',
    '....ooo..ooo....'
  ]);
  sprite('en_bear', { o: '#140c0a', b: '#734427', d: '#4a2915', s: '#b58057', r: '#ff6640' }, [
    '...oo......oo...', '..obboooooobbo..', '..obbbbbbbbbbo..', '..obbrbbbbrbbo..',
    '..obbbssssbbbo..', '..obbbsoosbbbo..', '.oobbbbbbbbbboo.', 'obbbbbbbbbbbbbbo',
    'obbbddddddddbbbo', 'obbbbbbbbbbbbbbo', '.oobbb....bbboo.', '..obbb....bbbo..',
    '..oooo....oooo..'
  ]);
  sprite('en_vampire', { o: '#0e0814', d: '#1f1829', p: '#e8e0eb', r: '#d1263d', w: '#ffffff' }, [
    '.....oooooo.....', '....oddddddo....', '...odppppppdo...', '...oprpppprpo...',
    '...opppwwpppo...', '..roooppppooor..', '.orrrddrrddrrro.', '.orrrddddddrrro.',
    '.orrrddddddrrro.', '..orrdd..ddrro..', '..orrd....drro..', '...ooo....ooo...'
  ]);
  sprite('en_ogre', { o: '#0f170d', g: '#5a8f43', r: '#ff4238', w: '#fff4d6', b: '#6e4526' }, [
    '....oooooooo....', '...oggggggggo...', '..oggrgggggrgo..', '..oggggggggggo..',
    '..oggwggggwggo..', '.oooggggggggooo.', 'ogggggbbbbgggggo', 'oggggbbbbbbggggo',
    'oggggbggggbggggo', 'oogggbbbbbbgggoo', '.ooggg....gggoo.', '..oggg....gggo..',
    '..oooo....oooo..'
  ]);
  sprite('en_dynamiter', {
    o: '#120c0a', h: '#4a3525', g: '#63d2ff', s: '#e8b992',
    c: '#2e2629', r: '#d9322c', y: '#ffd84d', b: '#78502e', w: '#fff7c2'
  }, [
    '.....oooooo.....', '....ohhhhhho....', '...ohssssssho...', '...osggssggso...',
    '...osssssssso...', '....oossssoo....', '..oooccccccooo..', '.oroccbccbcorwo.',
    '.oroccbbbbccryo.', '..ooccccccccoo..', '...occrccrcco...', '...occ....cco...',
    '...obb....bbo...', '...ooo....ooo...'
  ]);
  sprite('en_warlock', { o: '#10081c', p: '#5d268c', d: '#1c0f2e', e: '#10081a', c: '#ff4af6', g: '#ffd147' }, [
    '.......oo.......', '......oppo......', '.....oppppo.....', '....oppppppo....',
    '..ooppppppppoo..', '...oddeeeeddo...', '...oddecceddo...', '....ooppppoo....',
    '...oppppppppo...', '..opppggggpppo..', '..oppppppppppo..', '..oppppppppppo..',
    '...oooooooooo...'
  ]);
  sprite('en_minotaur', { o: '#140c0a', w: '#f0e4c8', b: '#783424', d: '#451a12', r: '#ff3838', g: '#ffd047' }, [
    'ww............ww', 'wwo..oooooo..oww', '.wwoobbbbbbooww.', '..oobbrbbrbboo..',
    '...obbbbbbbbo...', '...obbbggbbbo...', '..oobbbbbbbboo..', '.obbbbbddbbbbbo.',
    '.obbbbddddbbbbo.', '.obbbbbddbbbbbo.', '..oobbb..bbboo..', '...obbb..bbbo...',
    '...oooo..oooo...'
  ]);
  sprite('en_lich', {
    o: '#06030a', g: '#d4a644', w: '#edf6fc', b: '#94a7ba',
    s: '#526070', c: '#38f6ff', r: '#ff2a55', p: '#2d0f47', d: '#12071f'
  }, [
    '.g..g......g..g.', '.gg.gg....gg.gg.', '..gggggggggggg..', '..oowwwwwwwwoo..',
    '.owbwwwwwwwwbwo.', '.owboooowoooobwo', '.owbocroworcobwo', '.owboooowoooobwo',
    '..owbwwbobbwbwo.', '..oowowowowowoo.', '...oowowowowoo..', '.pooopppppppooop',
    'opppcvddddddvcpp', 'opppddddddddpppo', '.opppddp..pddpo.', '..o.op......po.o'
  ]);
  sprite('en_void_warlock', {
    o: '#090412', d: '#1b0b2e', p: '#4a1775', m: '#7d2ae8',
    v: '#ff3df0', c: '#a66bff', g: '#d6a449'
  }, [
    '......oooo......', '.....oppppo.....', '....opmppmpo....', '...opmppppmp....',
    '..ooppppppppoo..', '..odddoooodddo..', '..oddvvoovvddo..', '...oopggggpoo...',
    '.oopppmmmmpppoo.', 'ompppmddddmpppmo', 'oopppmddddmpppoo', '..opppddddpppo..',
    '..opppddddpppo..', '...o.oppppo.o...'
  ]);
  sprite('en_dread_skeleton', {
    o: '#0d060a', w: '#c9b7b0', d: '#7a6363', r: '#ff2e4c', c: '#48f5ff', k: '#241019'
  }, [
    '....oooooooo....', '...owwwwwwwwo...', '..owdwwwwwwdwo..', '..owrrwddwrrwo..',
    '..owwwddddwwwo..', '...owowwwowwo...', '....oooooooo....', '.rroowwwwwwoorr.',
    'r.owdowddwodwo.r', '..o..owkkwo..o..', '.....owddwo.....', '....owd..dwo....',
    '...owd....dwo...', '...oo......oo...'
  ]);

  sprite('barrel', { o: '#140d0a', b: '#8f562e', d: '#693c1e', m: '#5d6878' }, [
    '....oooooooo....', '...obbbbbbbbo...', '..ommmmmmmmmmo..', '..obbbddddbbbo..',
    '..obbbddddbbbo..', '..ommmmmmmmmmo..', '..obbbddddbbbo..', '..obbbddddbbbo..',
    '..ommmmmmmmmmo..', '...obbbbbbbbo...', '....oooooooo....'
  ]);
  sprite('chest', { o: '#170f0a', b: '#8c4c23', d: '#5e3115', g: '#d99c34', y: '#fff08a' }, [
    '................', '................', '..oooooooooooo..', '.obbbbbbbbbbbbo.',
    '.obggggggggggbo.', '.obbbbbggbbbbbo.', '.ogggggyygggggo.', '.obbbbbggbbbbbo.',
    '.obddddddddddbo.', '.obddddddddddbo.', '..oooooooooooo..'
  ]);
  sprite('coin', { o: '#2b1808', y: '#ffcf33', g: '#d98a1c', w: '#fff9b8' }, [
    '.....oooooo.....', '....oyyyyyyo....', '...oyywwwwyyo...', '...oyywggwyyo...',
    '...oyywggwyyo...', '...oyyggggyyo...', '....oyyyyyyo....', '.....oooooo.....'
  ], 8);
  sprite('gem', { o: '#101424', c: '#ff427b', d: '#a61442', w: '#ffcce0' }, [
    '......oooo......', '.....occcco.....', '....ocwccddo....', '...ocwccccddo...',
    '....occccddo....', '.....ocdddo.....', '......oooo......'
  ], 8);
  sprite('vial', { o: '#140e21', b: '#a86e3b', w: '#d6f5ff', p: '#bf4aff', c: '#66f5ff' }, [
    '......oooo......', '.....obbbbo.....', '......owwo......', '.....owppwo.....',
    '....owppppwo....', '...owppccppwo...', '...owppppppwo...', '....owppppwo....',
    '.....oooooo.....'
  ], 11);
  sprite('reliquary', { o: '#170e0a', g: '#ffd242', d: '#b06d15', c: '#48f5ff', w: '#ffffff' }, [
    '......gggg......', '.....gwwwwg.....', '....gwccccwg....', '...gwccwwccwg...',
    '..ggwccwwccwgg..', '.gddgwccccwgddg.', '..gggwccccwggg..', '...gggwwwwggg...',
    '....gggggggg....', '.....gddddg.....', '....gggggggg....', '....oooooooo....'
  ]);
}
