import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Announcement } from '../models/Announcement.js';
import { Delivery } from '../models/Delivery.js';
import { Innings } from '../models/Innings.js';
import { Match } from '../models/Match.js';
import { Opponent } from '../models/Opponent.js';
import { Player } from '../models/Player.js';
import { Series } from '../models/Series.js';
import { SeriesParticipant } from '../models/SeriesParticipant.js';
import { Team } from '../models/Team.js';

const PLAYER_NAMES = [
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

const seedDummyData = async () => {
  await mongoose.connect(env.mongodbUri);
  console.log('Connected to MongoDB for dummy data seeding...');

  // 1. Ensure 21 KSC Players
  const players = [];
  for (const raw of PLAYER_NAMES) {
    const playerName = raw.trim();
    const escaped = playerName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let p = await Player.findOne({ playerName: { $regex: `^${escaped}$`, $options: 'i' } });
    if (!p) {
      let seq = (await Player.countDocuments()) + 1;
      let playerCode = `KSC-P${String(seq).padStart(3, '0')}`;
      while (await Player.exists({ playerCode })) {
        seq += 1;
        playerCode = `KSC-P${String(seq).padStart(3, '0')}`;
      }
      p = await Player.create({
        playerCode,
        playerName,
        playingRole: 'All-rounder',
        status: 'Active',
      });
    }
    players.push(p);
  }

  // 2. Opponents
  let opp1 = await Opponent.findOne({ teamName: 'Cuttack Strikers' });
  if (!opp1) {
    opp1 = await Opponent.create({
      opponentCode: 'KSC-OPP001',
      teamName: 'Cuttack Strikers',
      homeGround: 'Barabati Practice Ground',
      location: 'Cuttack',
    });
  }
  let opp2 = await Opponent.findOne({ teamName: 'Bhubaneswar Blazers' });
  if (!opp2) {
    opp2 = await Opponent.create({
      opponentCode: 'KSC-OPP002',
      teamName: 'Bhubaneswar Blazers',
      homeGround: 'Kalinga Stadium Turf',
      location: 'Bhubaneswar',
    });
  }

  // 3. Active Series + Team A (Kulu XI) & Team B (Mahi XI)
  let series = await Series.findOne({ seriesCode: 'KSC-S001' });
  const teamAPlayers = players.slice(0, 11);
  const teamBPlayers = players.slice(11);

  if (!series) {
    series = await Series.create({
      seriesCode: 'KSC-S001',
      seriesName: 'KSC Winter Trophy 2026',
      description: 'Weekly KSC internal T10 & T20 championship series.',
      startDate: new Date(),
      matchFormat: 'T10',
      defaultOvers: 10,
      status: 'Active',
    });

    await Team.insertMany([
      {
        seriesId: series._id,
        teamName: 'Team A',
        displayName: 'Kulu XI',
        players: teamAPlayers.map((p) => p._id),
      },
      {
        seriesId: series._id,
        teamName: 'Team B',
        displayName: 'Mahi XI',
        players: teamBPlayers.map((p) => p._id),
      },
    ]);

    await SeriesParticipant.insertMany([
      ...teamAPlayers.map((p) => ({
        seriesId: series._id,
        playerId: p._id,
        assignedTeam: 'Team A',
      })),
      ...teamBPlayers.map((p) => ({
        seriesId: series._id,
        playerId: p._id,
        assignedTeam: 'Team B',
      })),
    ]);
  }

  // 4. Completed Internal Match with realistic deliveries
  const existingMatch = await Match.findOne({ matchCode: 'KSC-M0001' });
  if (!existingMatch) {
    const completedMatch = await Match.create({
      matchCode: 'KSC-M0001',
      matchType: 'Internal',
      seriesId: series._id,
      teamAName: 'Kulu XI',
      teamBName: 'Mahi XI',
      teamAPlayers: teamAPlayers.map((p) => p._id),
      teamBPlayers: teamBPlayers.map((p) => p._id),
      venue: 'KSC Main Ground',
      matchDate: new Date(),
      matchFormat: 'T10',
      overs: 10,
      toss: { wonBy: 'Kulu XI', decision: 'Bat' },
      status: 'Completed',
      result: {
        winner: 'Kulu XI',
        summary: 'Kulu XI won by 12 runs',
        playerOfMatchId: teamAPlayers[0]._id,
      },
    });

    const inn1 = await Innings.create({
      matchId: completedMatch._id,
      inningsNumber: 1,
      battingTeamName: 'Kulu XI',
      bowlingTeamName: 'Mahi XI',
      totalRuns: 24,
      wickets: 1,
      legalBalls: 6,
      isCompleted: true,
    });

    const inn2 = await Innings.create({
      matchId: completedMatch._id,
      inningsNumber: 2,
      battingTeamName: 'Mahi XI',
      bowlingTeamName: 'Kulu XI',
      totalRuns: 12,
      wickets: 2,
      legalBalls: 6,
      isCompleted: true,
    });

    const batA1 = teamAPlayers[0];
    const batA2 = teamAPlayers[1];
    const bowlB1 = teamBPlayers[0];
    const batB1 = teamBPlayers[0];
    const bowlA1 = teamAPlayers[2];

    await Delivery.insertMany([
      {
        matchId: completedMatch._id,
        inningsId: inn1._id,
        inningsNumber: 1,
        overNumber: 0,
        ballInOver: 1,
        batsmanId: batA1._id,
        batsmanName: batA1.playerName,
        bowlerId: bowlB1._id,
        bowlerName: bowlB1.playerName,
        runsOffBat: 4,
        totalRunsOnBall: 4,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn1._id,
        inningsNumber: 1,
        overNumber: 0,
        ballInOver: 2,
        batsmanId: batA1._id,
        batsmanName: batA1.playerName,
        bowlerId: bowlB1._id,
        bowlerName: bowlB1.playerName,
        runsOffBat: 6,
        totalRunsOnBall: 6,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn1._id,
        inningsNumber: 1,
        overNumber: 0,
        ballInOver: 3,
        batsmanId: batA1._id,
        batsmanName: batA1.playerName,
        bowlerId: bowlB1._id,
        bowlerName: bowlB1.playerName,
        runsOffBat: 6,
        totalRunsOnBall: 6,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn1._id,
        inningsNumber: 1,
        overNumber: 0,
        ballInOver: 4,
        batsmanId: batA1._id,
        batsmanName: batA1.playerName,
        bowlerId: bowlB1._id,
        bowlerName: bowlB1.playerName,
        runsOffBat: 0,
        totalRunsOnBall: 0,
        isWicket: true,
        wicketType: 'Caught',
        dismissedPlayerId: batA1._id,
        dismissedPlayerName: batA1.playerName,
        bowlerCredited: true,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn1._id,
        inningsNumber: 1,
        overNumber: 0,
        ballInOver: 5,
        batsmanId: batA2._id,
        batsmanName: batA2.playerName,
        bowlerId: bowlB1._id,
        bowlerName: bowlB1.playerName,
        runsOffBat: 4,
        totalRunsOnBall: 4,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn1._id,
        inningsNumber: 1,
        overNumber: 0,
        ballInOver: 6,
        batsmanId: batA2._id,
        batsmanName: batA2.playerName,
        bowlerId: bowlB1._id,
        bowlerName: bowlB1.playerName,
        runsOffBat: 4,
        totalRunsOnBall: 4,
      },
      // Innings 2
      {
        matchId: completedMatch._id,
        inningsId: inn2._id,
        inningsNumber: 2,
        overNumber: 0,
        ballInOver: 1,
        batsmanId: batB1._id,
        batsmanName: batB1.playerName,
        bowlerId: bowlA1._id,
        bowlerName: bowlA1.playerName,
        runsOffBat: 4,
        totalRunsOnBall: 4,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn2._id,
        inningsNumber: 2,
        overNumber: 0,
        ballInOver: 2,
        batsmanId: batB1._id,
        batsmanName: batB1.playerName,
        bowlerId: bowlA1._id,
        bowlerName: bowlA1.playerName,
        runsOffBat: 6,
        totalRunsOnBall: 6,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn2._id,
        inningsNumber: 2,
        overNumber: 0,
        ballInOver: 3,
        batsmanId: batB1._id,
        batsmanName: batB1.playerName,
        bowlerId: bowlA1._id,
        bowlerName: bowlA1.playerName,
        runsOffBat: 0,
        totalRunsOnBall: 0,
        isWicket: true,
        wicketType: 'Bowled',
        dismissedPlayerId: batB1._id,
        dismissedPlayerName: batB1.playerName,
        bowlerCredited: true,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn2._id,
        inningsNumber: 2,
        overNumber: 0,
        ballInOver: 4,
        batsmanId: teamBPlayers[1]._id,
        batsmanName: teamBPlayers[1].playerName,
        bowlerId: bowlA1._id,
        bowlerName: bowlA1.playerName,
        runsOffBat: 2,
        totalRunsOnBall: 2,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn2._id,
        inningsNumber: 2,
        overNumber: 0,
        ballInOver: 5,
        batsmanId: teamBPlayers[1]._id,
        batsmanName: teamBPlayers[1].playerName,
        bowlerId: bowlA1._id,
        bowlerName: bowlA1.playerName,
        runsOffBat: 0,
        totalRunsOnBall: 0,
        isWicket: true,
        wicketType: 'LBW',
        dismissedPlayerId: teamBPlayers[1]._id,
        dismissedPlayerName: teamBPlayers[1].playerName,
        bowlerCredited: true,
      },
      {
        matchId: completedMatch._id,
        inningsId: inn2._id,
        inningsNumber: 2,
        overNumber: 0,
        ballInOver: 6,
        batsmanId: teamBPlayers[2]._id,
        batsmanName: teamBPlayers[2].playerName,
        bowlerId: bowlA1._id,
        bowlerName: bowlA1.playerName,
        runsOffBat: 0,
        totalRunsOnBall: 0,
      },
    ]);

    // 5. Live Match
    await Match.create({
      matchCode: 'KSC-M0002',
      matchType: 'Internal',
      seriesId: series._id,
      teamAName: 'Kulu XI',
      teamBName: 'Mahi XI',
      teamAPlayers: teamAPlayers.map((p) => p._id),
      teamBPlayers: teamBPlayers.map((p) => p._id),
      venue: 'KSC Main Ground',
      matchDate: new Date(),
      matchFormat: 'T10',
      overs: 10,
      toss: { wonBy: 'Mahi XI', decision: 'Bat' },
      status: 'Live',
    });

    // 6. Upcoming Inbound Match
    await Match.create({
      matchCode: 'KSC-M0003',
      matchType: 'Inbound',
      opponentId: opp1._id,
      teamAName: 'KSC XI',
      teamBName: opp1.teamName,
      teamAPlayers: teamAPlayers.map((p) => p._id),
      venue: 'KSC Main Ground',
      matchDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      matchFormat: 'T20',
      overs: 20,
      status: 'Upcoming',
    });
  }

  // 7. Announcements
  const annCount = await Announcement.countDocuments();
  if (annCount === 0) {
    await Announcement.insertMany([
      {
        title: 'Sunday Match Schedule – KSC Main Ground',
        message: 'All KSC players report by 6:30 AM sharp for Kulu XI vs Mahi XI.',
        category: 'Match Schedule',
        isPinned: true,
      },
      {
        title: 'KSC Winter Trophy 2026 Underway',
        message: 'Kulu XI takes Match 1 by 12 runs! Live scoring active for Match 2.',
        category: 'Result',
        isPinned: false,
      },
    ]);
  }

  console.log('Dummy data seeded successfully!');
  await mongoose.disconnect();
};

seedDummyData().catch((err) => {
  console.error('Dummy seed error:', err.message);
  process.exit(1);
});
