import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Player } from '../models/Player.js';

const PLAYERS_TO_SEED = [
  'Kulu bhai (C)',
  'Tapas bhaina',
  'Jaga bhai',
  'Pankaj bhai',
  'pradesh bhai',
  'Adarsh bhai',
  'Ashish',
  'Durga',
  'Mithun',
  'Rohit',
  'Muna bhai',
  'Mahi bhai (c)',
  'Chakara bhai',
  'Rajesh bhai',
  'Papu bhai',
  'Amar',
  'Kishan bhai (N)',
  'Jiban',
  'Manoj',
  'Krushna',
  'Pintu bhai',
];

const seedPlayers = async () => {
  await mongoose.connect(env.mongodbUri);

  let inserted = 0;
  let skipped = 0;

  for (const rawName of PLAYERS_TO_SEED) {
    const playerName = rawName.trim();
    const escaped = playerName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const exists = await Player.findOne({
      playerName: { $regex: `^${escaped}$`, $options: 'i' },
    });

    if (exists) {
      skipped += 1;
      continue;
    }

    const count = await Player.countDocuments();
    let seq = count + 1;
    let playerCode = `KSC-P${String(seq).padStart(3, '0')}`;
    while (await Player.exists({ playerCode })) {
      seq += 1;
      playerCode = `KSC-P${String(seq).padStart(3, '0')}`;
    }

    await Player.create({
      playerCode,
      playerName,
      playingRole: 'All-rounder',
      status: 'Active',
    });
    inserted += 1;
  }

  console.log(`Seed complete: ${inserted} inserted, ${skipped} already existed.`);
  await mongoose.disconnect();
};

seedPlayers().catch((err) => {
  console.error('Failed to seed players:', err.message);
  process.exit(1);
});
