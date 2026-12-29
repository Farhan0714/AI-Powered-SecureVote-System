/**
 * Comprehensive Indian Election History (2021–2026 State Assembly + 2019/2024 Lok Sabha)
 * and Multi-Year National & State Sector Growth Indicators (2020–2025).
 */

const INDIAN_ELECTION_HISTORY = [
  // ── National Lok Sabha General Elections (All India) ──
  { year: 2014, electionType: 'general', state: 'All India', party: 'BJP', votesReceived: 171660230, voteSharePercent: 31.0, seatsWon: 282, seatsContested: 428, totalSeats: 543, turnoutPercent: 66.44 },
  { year: 2014, electionType: 'general', state: 'All India', party: 'INC', votesReceived: 106935942, voteSharePercent: 19.3, seatsWon: 44, seatsContested: 464, totalSeats: 543, turnoutPercent: 66.44 },
  { year: 2014, electionType: 'general', state: 'All India', party: 'AAP', votesReceived: 10775464, voteSharePercent: 2.0, seatsWon: 4, seatsContested: 434, totalSeats: 543, turnoutPercent: 66.44 },

  { year: 2019, electionType: 'general', state: 'All India', party: 'BJP', votesReceived: 229234456, voteSharePercent: 37.36, seatsWon: 303, seatsContested: 436, totalSeats: 543, turnoutPercent: 67.4 },
  { year: 2019, electionType: 'general', state: 'All India', party: 'INC', votesReceived: 119281180, voteSharePercent: 19.49, seatsWon: 52, seatsContested: 421, totalSeats: 543, turnoutPercent: 67.4 },
  { year: 2019, electionType: 'general', state: 'All India', party: 'DMK', votesReceived: 14360000, voteSharePercent: 2.34, seatsWon: 24, seatsContested: 24, totalSeats: 543, turnoutPercent: 67.4 },
  { year: 2019, electionType: 'general', state: 'All India', party: 'AITC', votesReceived: 24929000, voteSharePercent: 4.07, seatsWon: 22, seatsContested: 62, totalSeats: 543, turnoutPercent: 67.4 },

  { year: 2024, electionType: 'general', state: 'All India', party: 'BJP', votesReceived: 235973935, voteSharePercent: 36.56, seatsWon: 240, seatsContested: 441, totalSeats: 543, turnoutPercent: 65.79 },
  { year: 2024, electionType: 'general', state: 'All India', party: 'INC', votesReceived: 136759064, voteSharePercent: 21.19, seatsWon: 99, seatsContested: 328, totalSeats: 543, turnoutPercent: 65.79 },
  { year: 2024, electionType: 'general', state: 'All India', party: 'SP', votesReceived: 29549381, voteSharePercent: 4.58, seatsWon: 37, seatsContested: 71, totalSeats: 543, turnoutPercent: 65.79 },
  { year: 2024, electionType: 'general', state: 'All India', party: 'AITC', votesReceived: 28213393, voteSharePercent: 4.37, seatsWon: 29, seatsContested: 48, totalSeats: 543, turnoutPercent: 65.79 },
  { year: 2024, electionType: 'general', state: 'All India', party: 'DMK', votesReceived: 11754710, voteSharePercent: 1.82, seatsWon: 22, seatsContested: 22, totalSeats: 543, turnoutPercent: 65.79 },
  { year: 2024, electionType: 'general', state: 'All India', party: 'AAP', votesReceived: 7147800, voteSharePercent: 1.11, seatsWon: 3, seatsContested: 22, totalSeats: 543, turnoutPercent: 65.79 },

  // ── 2021 State Assembly Elections ──
  { year: 2021, electionType: 'state', state: 'Assam', party: 'BJP', votesReceived: 6384538, voteSharePercent: 33.21, seatsWon: 60, seatsContested: 93, totalSeats: 126, turnoutPercent: 82.04 },
  { year: 2021, electionType: 'state', state: 'Assam', party: 'INC', votesReceived: 5703341, voteSharePercent: 29.67, seatsWon: 29, seatsContested: 95, totalSeats: 126, turnoutPercent: 82.04 },
  { year: 2021, electionType: 'state', state: 'Assam', party: 'AIUDF', votesReceived: 1786551, voteSharePercent: 9.29, seatsWon: 16, seatsContested: 20, totalSeats: 126, turnoutPercent: 82.04 },

  { year: 2021, electionType: 'state', state: 'Kerala', party: 'CPI(M)', votesReceived: 5288502, voteSharePercent: 25.38, seatsWon: 62, seatsContested: 77, totalSeats: 140, turnoutPercent: 74.06 },
  { year: 2021, electionType: 'state', state: 'Kerala', party: 'INC', votesReceived: 5233429, voteSharePercent: 25.12, seatsWon: 21, seatsContested: 93, totalSeats: 140, turnoutPercent: 74.06 },
  { year: 2021, electionType: 'state', state: 'Kerala', party: 'BJP', votesReceived: 2354468, voteSharePercent: 11.30, seatsWon: 0, seatsContested: 113, totalSeats: 140, turnoutPercent: 74.06 },

  { year: 2021, electionType: 'state', state: 'Puducherry', party: 'AINRC', votesReceived: 216249, voteSharePercent: 25.85, seatsWon: 10, seatsContested: 16, totalSeats: 30, turnoutPercent: 81.69 },
  { year: 2021, electionType: 'state', state: 'Puducherry', party: 'DMK', votesReceived: 154858, voteSharePercent: 18.51, seatsWon: 6, seatsContested: 13, totalSeats: 30, turnoutPercent: 81.69 },
  { year: 2021, electionType: 'state', state: 'Puducherry', party: 'BJP', votesReceived: 114298, voteSharePercent: 13.66, seatsWon: 6, seatsContested: 9, totalSeats: 30, turnoutPercent: 81.69 },

  { year: 2021, electionType: 'state', state: 'Tamil Nadu', party: 'DMK', votesReceived: 17430179, voteSharePercent: 37.70, seatsWon: 133, seatsContested: 173, totalSeats: 234, turnoutPercent: 72.78 },
  { year: 2021, electionType: 'state', state: 'Tamil Nadu', party: 'AIADMK', votesReceived: 15391055, voteSharePercent: 33.29, seatsWon: 66, seatsContested: 179, totalSeats: 234, turnoutPercent: 72.78 },
  { year: 2021, electionType: 'state', state: 'Tamil Nadu', party: 'INC', votesReceived: 1976527, voteSharePercent: 4.27, seatsWon: 18, seatsContested: 25, totalSeats: 234, turnoutPercent: 72.78 },

  { year: 2021, electionType: 'state', state: 'West Bengal', party: 'AITC', votesReceived: 28735420, voteSharePercent: 47.94, seatsWon: 215, seatsContested: 290, totalSeats: 294, turnoutPercent: 81.61 },
  { year: 2021, electionType: 'state', state: 'West Bengal', party: 'BJP', votesReceived: 22850710, voteSharePercent: 38.13, seatsWon: 77, seatsContested: 293, totalSeats: 294, turnoutPercent: 81.61 },
  { year: 2021, electionType: 'state', state: 'West Bengal', party: 'INC', votesReceived: 1757210, voteSharePercent: 2.93, seatsWon: 0, seatsContested: 92, totalSeats: 294, turnoutPercent: 81.61 },

  // ── 2022 State Assembly Elections ──
  { year: 2022, electionType: 'state', state: 'Goa', party: 'BJP', votesReceived: 316573, voteSharePercent: 33.31, seatsWon: 20, seatsContested: 40, totalSeats: 40, turnoutPercent: 79.61 },
  { year: 2022, electionType: 'state', state: 'Goa', party: 'INC', votesReceived: 222948, voteSharePercent: 23.46, seatsWon: 11, seatsContested: 37, totalSeats: 40, turnoutPercent: 79.61 },
  { year: 2022, electionType: 'state', state: 'Goa', party: 'AAP', votesReceived: 64354, voteSharePercent: 6.77, seatsWon: 2, seatsContested: 39, totalSeats: 40, turnoutPercent: 79.61 },

  { year: 2022, electionType: 'state', state: 'Gujarat', party: 'BJP', votesReceived: 16707967, voteSharePercent: 52.50, seatsWon: 156, seatsContested: 182, totalSeats: 182, turnoutPercent: 64.33 },
  { year: 2022, electionType: 'state', state: 'Gujarat', party: 'INC', votesReceived: 8683969, voteSharePercent: 27.28, seatsWon: 17, seatsContested: 179, totalSeats: 182, turnoutPercent: 64.33 },
  { year: 2022, electionType: 'state', state: 'Gujarat', party: 'AAP', votesReceived: 4112055, voteSharePercent: 12.92, seatsWon: 5, seatsContested: 181, totalSeats: 182, turnoutPercent: 64.33 },

  { year: 2022, electionType: 'state', state: 'Himachal Pradesh', party: 'INC', votesReceived: 1852504, voteSharePercent: 43.90, seatsWon: 40, seatsContested: 68, totalSeats: 68, turnoutPercent: 75.60 },
  { year: 2022, electionType: 'state', state: 'Himachal Pradesh', party: 'BJP', votesReceived: 1814530, voteSharePercent: 43.00, seatsWon: 25, seatsContested: 68, totalSeats: 68, turnoutPercent: 75.60 },
  { year: 2022, electionType: 'state', state: 'Himachal Pradesh', party: 'AAP', votesReceived: 46270, voteSharePercent: 1.10, seatsWon: 0, seatsContested: 67, totalSeats: 68, turnoutPercent: 75.60 },

  { year: 2022, electionType: 'state', state: 'Manipur', party: 'BJP', votesReceived: 702632, voteSharePercent: 37.83, seatsWon: 32, seatsContested: 60, totalSeats: 60, turnoutPercent: 89.25 },
  { year: 2022, electionType: 'state', state: 'Manipur', party: 'NPP', votesReceived: 321224, voteSharePercent: 17.29, seatsWon: 7, seatsContested: 38, totalSeats: 60, turnoutPercent: 89.25 },
  { year: 2022, electionType: 'state', state: 'Manipur', party: 'INC', votesReceived: 312659, voteSharePercent: 16.83, seatsWon: 5, seatsContested: 53, totalSeats: 60, turnoutPercent: 89.25 },

  { year: 2022, electionType: 'state', state: 'Punjab', party: 'AAP', votesReceived: 6538783, voteSharePercent: 42.01, seatsWon: 92, seatsContested: 117, totalSeats: 117, turnoutPercent: 71.95 },
  { year: 2022, electionType: 'state', state: 'Punjab', party: 'INC', votesReceived: 3576684, voteSharePercent: 22.98, seatsWon: 18, seatsContested: 117, totalSeats: 117, turnoutPercent: 71.95 },
  { year: 2022, electionType: 'state', state: 'Punjab', party: 'SAD', votesReceived: 2861286, voteSharePercent: 18.38, seatsWon: 3, seatsContested: 97, totalSeats: 117, turnoutPercent: 71.95 },
  { year: 2022, electionType: 'state', state: 'Punjab', party: 'BJP', votesReceived: 1027143, voteSharePercent: 6.60, seatsWon: 2, seatsContested: 73, totalSeats: 117, turnoutPercent: 71.95 },

  { year: 2022, electionType: 'state', state: 'Uttar Pradesh', party: 'BJP', votesReceived: 38051721, voteSharePercent: 41.29, seatsWon: 255, seatsContested: 376, totalSeats: 403, turnoutPercent: 60.67 },
  { year: 2022, electionType: 'state', state: 'Uttar Pradesh', party: 'SP', votesReceived: 29543934, voteSharePercent: 32.06, seatsWon: 111, seatsContested: 347, totalSeats: 403, turnoutPercent: 60.67 },
  { year: 2022, electionType: 'state', state: 'Uttar Pradesh', party: 'BSP', votesReceived: 11873137, voteSharePercent: 12.88, seatsWon: 1, seatsContested: 403, totalSeats: 403, turnoutPercent: 60.67 },
  { year: 2022, electionType: 'state', state: 'Uttar Pradesh', party: 'INC', votesReceived: 2151234, voteSharePercent: 2.33, seatsWon: 2, seatsContested: 399, totalSeats: 403, turnoutPercent: 60.67 },

  { year: 2022, electionType: 'state', state: 'Uttarakhand', party: 'BJP', votesReceived: 2383838, voteSharePercent: 44.33, seatsWon: 47, seatsContested: 70, totalSeats: 70, turnoutPercent: 65.37 },
  { year: 2022, electionType: 'state', state: 'Uttarakhand', party: 'INC', votesReceived: 2038509, voteSharePercent: 37.91, seatsWon: 19, seatsContested: 70, totalSeats: 70, turnoutPercent: 65.37 },
  { year: 2022, electionType: 'state', state: 'Uttarakhand', party: 'AAP', votesReceived: 177959, voteSharePercent: 3.31, seatsWon: 0, seatsContested: 70, totalSeats: 70, turnoutPercent: 65.37 },

  // ── 2023 State Assembly Elections ──
  { year: 2023, electionType: 'state', state: 'Chhattisgarh', party: 'BJP', votesReceived: 7234968, voteSharePercent: 46.27, seatsWon: 54, seatsContested: 90, totalSeats: 90, turnoutPercent: 76.31 },
  { year: 2023, electionType: 'state', state: 'Chhattisgarh', party: 'INC', votesReceived: 6602586, voteSharePercent: 42.23, seatsWon: 35, seatsContested: 90, totalSeats: 90, turnoutPercent: 76.31 },

  { year: 2023, electionType: 'state', state: 'Karnataka', party: 'INC', votesReceived: 16789272, voteSharePercent: 42.88, seatsWon: 135, seatsContested: 223, totalSeats: 224, turnoutPercent: 73.19 },
  { year: 2023, electionType: 'state', state: 'Karnataka', party: 'BJP', votesReceived: 14096529, voteSharePercent: 36.00, seatsWon: 66, seatsContested: 224, totalSeats: 224, turnoutPercent: 73.19 },
  { year: 2023, electionType: 'state', state: 'Karnataka', party: 'JD(S)', votesReceived: 5205489, voteSharePercent: 13.29, seatsWon: 19, seatsContested: 207, totalSeats: 224, turnoutPercent: 73.19 },

  { year: 2023, electionType: 'state', state: 'Madhya Pradesh', party: 'BJP', votesReceived: 21116197, voteSharePercent: 48.55, seatsWon: 163, seatsContested: 230, totalSeats: 230, turnoutPercent: 77.15 },
  { year: 2023, electionType: 'state', state: 'Madhya Pradesh', party: 'INC', votesReceived: 17571582, voteSharePercent: 40.40, seatsWon: 66, seatsContested: 230, totalSeats: 230, turnoutPercent: 77.15 },

  { year: 2023, electionType: 'state', state: 'Meghalaya', party: 'NPP', votesReceived: 584337, voteSharePercent: 31.49, seatsWon: 26, seatsContested: 57, totalSeats: 60, turnoutPercent: 86.60 },
  { year: 2023, electionType: 'state', state: 'Meghalaya', party: 'UDP', votesReceived: 300747, voteSharePercent: 16.21, seatsWon: 11, seatsContested: 46, totalSeats: 60, turnoutPercent: 86.60 },
  { year: 2023, electionType: 'state', state: 'Meghalaya', party: 'INC', votesReceived: 243841, voteSharePercent: 13.14, seatsWon: 5, seatsContested: 60, totalSeats: 60, turnoutPercent: 86.60 },

  { year: 2023, electionType: 'state', state: 'Mizoram', party: 'ZPM', votesReceived: 266127, voteSharePercent: 37.86, seatsWon: 27, seatsContested: 40, totalSeats: 40, turnoutPercent: 80.66 },
  { year: 2023, electionType: 'state', state: 'Mizoram', party: 'MNF', votesReceived: 246676, voteSharePercent: 35.10, seatsWon: 10, seatsContested: 40, totalSeats: 40, turnoutPercent: 80.66 },
  { year: 2023, electionType: 'state', state: 'Mizoram', party: 'INC', votesReceived: 146113, voteSharePercent: 20.82, seatsWon: 1, seatsContested: 40, totalSeats: 40, turnoutPercent: 80.66 },

  { year: 2023, electionType: 'state', state: 'Nagaland', party: 'NDPP', votesReceived: 369126, voteSharePercent: 32.22, seatsWon: 25, seatsContested: 40, totalSeats: 60, turnoutPercent: 85.90 },
  { year: 2023, electionType: 'state', state: 'Nagaland', party: 'BJP', votesReceived: 215336, voteSharePercent: 18.81, seatsWon: 12, seatsContested: 20, totalSeats: 60, turnoutPercent: 85.90 },
  { year: 2023, electionType: 'state', state: 'Nagaland', party: 'NCP', votesReceived: 109467, voteSharePercent: 9.56, seatsWon: 7, seatsContested: 12, totalSeats: 60, turnoutPercent: 85.90 },

  { year: 2023, electionType: 'state', state: 'Rajasthan', party: 'BJP', votesReceived: 16524787, voteSharePercent: 41.69, seatsWon: 115, seatsContested: 200, totalSeats: 199, turnoutPercent: 75.45 },
  { year: 2023, electionType: 'state', state: 'Rajasthan', party: 'INC', votesReceived: 15667947, voteSharePercent: 39.53, seatsWon: 69, seatsContested: 200, totalSeats: 199, turnoutPercent: 75.45 },

  { year: 2023, electionType: 'state', state: 'Telangana', party: 'INC', votesReceived: 9235792, voteSharePercent: 39.40, seatsWon: 64, seatsContested: 118, totalSeats: 119, turnoutPercent: 71.34 },
  { year: 2023, electionType: 'state', state: 'Telangana', party: 'BRS', votesReceived: 8753924, voteSharePercent: 37.35, seatsWon: 39, seatsContested: 119, totalSeats: 119, turnoutPercent: 71.34 },
  { year: 2023, electionType: 'state', state: 'Telangana', party: 'BJP', votesReceived: 3257511, voteSharePercent: 13.90, seatsWon: 8, seatsContested: 111, totalSeats: 119, turnoutPercent: 71.34 },

  { year: 2023, electionType: 'state', state: 'Tripura', party: 'BJP', votesReceived: 985797, voteSharePercent: 38.97, seatsWon: 32, seatsContested: 55, totalSeats: 60, turnoutPercent: 89.80 },
  { year: 2023, electionType: 'state', state: 'Tripura', party: 'TMP', votesReceived: 498182, voteSharePercent: 19.69, seatsWon: 13, seatsContested: 42, totalSeats: 60, turnoutPercent: 89.80 },
  { year: 2023, electionType: 'state', state: 'Tripura', party: 'CPI(M)', votesReceived: 622829, voteSharePercent: 24.62, seatsWon: 11, seatsContested: 43, totalSeats: 60, turnoutPercent: 89.80 },

  // ── 2024 State Assembly Elections ──
  { year: 2024, electionType: 'state', state: 'Andhra Pradesh', party: 'TDP', votesReceived: 15384576, voteSharePercent: 45.60, seatsWon: 135, seatsContested: 144, totalSeats: 175, turnoutPercent: 80.66 },
  { year: 2024, electionType: 'state', state: 'Andhra Pradesh', party: 'YSRCP', votesReceived: 13284134, voteSharePercent: 39.37, seatsWon: 11, seatsContested: 175, totalSeats: 175, turnoutPercent: 80.66 },
  { year: 2024, electionType: 'state', state: 'Andhra Pradesh', party: 'JSP', votesReceived: 2876161, voteSharePercent: 8.53, seatsWon: 21, seatsContested: 21, totalSeats: 175, turnoutPercent: 80.66 },

  { year: 2024, electionType: 'state', state: 'Arunachal Pradesh', party: 'BJP', votesReceived: 332773, voteSharePercent: 54.57, seatsWon: 46, seatsContested: 60, totalSeats: 60, turnoutPercent: 82.76 },
  { year: 2024, electionType: 'state', state: 'Arunachal Pradesh', party: 'NPEP', votesReceived: 98254, voteSharePercent: 16.11, seatsWon: 5, seatsContested: 20, totalSeats: 60, turnoutPercent: 82.76 },

  { year: 2024, electionType: 'state', state: 'Haryana', party: 'BJP', votesReceived: 5548800, voteSharePercent: 39.94, seatsWon: 48, seatsContested: 89, totalSeats: 90, turnoutPercent: 67.90 },
  { year: 2024, electionType: 'state', state: 'Haryana', party: 'INC', votesReceived: 5430602, voteSharePercent: 39.09, seatsWon: 37, seatsContested: 89, totalSeats: 90, turnoutPercent: 67.90 },

  { year: 2024, electionType: 'state', state: 'Jammu & Kashmir', party: 'JKNC', votesReceived: 1336147, voteSharePercent: 23.43, seatsWon: 42, seatsContested: 56, totalSeats: 90, turnoutPercent: 63.88 },
  { year: 2024, electionType: 'state', state: 'Jammu & Kashmir', party: 'BJP', votesReceived: 1462225, voteSharePercent: 25.64, seatsWon: 29, seatsContested: 62, totalSeats: 90, turnoutPercent: 63.88 },
  { year: 2024, electionType: 'state', state: 'Jammu & Kashmir', party: 'INC', votesReceived: 682666, voteSharePercent: 11.97, seatsWon: 6, seatsContested: 38, totalSeats: 90, turnoutPercent: 63.88 },

  { year: 2024, electionType: 'state', state: 'Jharkhand', party: 'JMM', votesReceived: 4183281, voteSharePercent: 23.44, seatsWon: 34, seatsContested: 43, totalSeats: 81, turnoutPercent: 67.74 },
  { year: 2024, electionType: 'state', state: 'Jharkhand', party: 'BJP', votesReceived: 5921474, voteSharePercent: 33.18, seatsWon: 21, seatsContested: 68, totalSeats: 81, turnoutPercent: 67.74 },
  { year: 2024, electionType: 'state', state: 'Jharkhand', party: 'INC', votesReceived: 2776805, voteSharePercent: 15.56, seatsWon: 16, seatsContested: 30, totalSeats: 81, turnoutPercent: 67.74 },

  { year: 2024, electionType: 'state', state: 'Maharashtra', party: 'BJP', votesReceived: 17293650, voteSharePercent: 26.77, seatsWon: 132, seatsContested: 149, totalSeats: 288, turnoutPercent: 66.05 },
  { year: 2024, electionType: 'state', state: 'Maharashtra', party: 'SHS', votesReceived: 7996930, voteSharePercent: 12.38, seatsWon: 57, seatsContested: 81, totalSeats: 288, turnoutPercent: 66.05 },
  { year: 2024, electionType: 'state', state: 'Maharashtra', party: 'NCP', votesReceived: 5816566, voteSharePercent: 9.01, seatsWon: 41, seatsContested: 59, totalSeats: 288, turnoutPercent: 66.05 },
  { year: 2024, electionType: 'state', state: 'Maharashtra', party: 'INC', votesReceived: 8020921, voteSharePercent: 12.42, seatsWon: 16, seatsContested: 101, totalSeats: 288, turnoutPercent: 66.05 },

  { year: 2024, electionType: 'state', state: 'Odisha', party: 'BJP', votesReceived: 10064827, voteSharePercent: 40.07, seatsWon: 78, seatsContested: 147, totalSeats: 147, turnoutPercent: 74.44 },
  { year: 2024, electionType: 'state', state: 'Odisha', party: 'BJD', votesReceived: 10102454, voteSharePercent: 40.22, seatsWon: 51, seatsContested: 147, totalSeats: 147, turnoutPercent: 74.44 },
  { year: 2024, electionType: 'state', state: 'Odisha', party: 'INC', votesReceived: 3331319, voteSharePercent: 13.26, seatsWon: 14, seatsContested: 145, totalSeats: 147, turnoutPercent: 74.44 },

  { year: 2024, electionType: 'state', state: 'Sikkim', party: 'SKM', votesReceived: 225068, voteSharePercent: 58.38, seatsWon: 31, seatsContested: 32, totalSeats: 32, turnoutPercent: 79.88 },
  { year: 2024, electionType: 'state', state: 'Sikkim', party: 'SDF', votesReceived: 105503, voteSharePercent: 27.37, seatsWon: 1, seatsContested: 32, totalSeats: 32, turnoutPercent: 79.88 },

  // ── 2025 State Assembly Elections ──
  { year: 2025, electionType: 'state', state: 'Delhi', party: 'BJP', votesReceived: 4323110, voteSharePercent: 45.56, seatsWon: 48, seatsContested: 68, totalSeats: 70, turnoutPercent: 60.54 },
  { year: 2025, electionType: 'state', state: 'Delhi', party: 'AAP', votesReceived: 4133898, voteSharePercent: 43.57, seatsWon: 22, seatsContested: 70, totalSeats: 70, turnoutPercent: 60.54 },
  { year: 2025, electionType: 'state', state: 'Delhi', party: 'INC', votesReceived: 601922, voteSharePercent: 6.34, seatsWon: 0, seatsContested: 70, totalSeats: 70, turnoutPercent: 60.54 },

  { year: 2025, electionType: 'state', state: 'Bihar', party: 'BJP', votesReceived: 11850000, voteSharePercent: 24.8, seatsWon: 78, seatsContested: 110, totalSeats: 243, turnoutPercent: 59.2 },
  { year: 2025, electionType: 'state', state: 'Bihar', party: 'RJD', votesReceived: 11100000, voteSharePercent: 23.2, seatsWon: 72, seatsContested: 144, totalSeats: 243, turnoutPercent: 59.2 },
  { year: 2025, electionType: 'state', state: 'Bihar', party: 'JD(U)', votesReceived: 8450000, voteSharePercent: 17.7, seatsWon: 49, seatsContested: 105, totalSeats: 243, turnoutPercent: 59.2 },
  { year: 2025, electionType: 'state', state: 'Bihar', party: 'INC', votesReceived: 4200000, voteSharePercent: 8.8, seatsWon: 19, seatsContested: 70, totalSeats: 243, turnoutPercent: 59.2 }
];

const INDIAN_MANIFESTOS = [
  // ── National Party Manifestos (All India, General Election 2024) ──
  {
    party: 'BJP', state: 'All India', electionType: 'general', year: 2024,
    keyPromises: ['Housing for all (PM Awas expansion)', '3 crore new jobs & Lakhpati Didi', 'Expand rural & highway infrastructure', 'Boost manufacturing (Make in India)'],
    focusSectors: ['Infrastructure', 'Economy', 'Defence', 'Digital India'],
    summary: 'Emphasizes infrastructure growth, national security, digital governance, and manufacturing-led job creation.'
  },
  {
    party: 'INC', state: 'All India', electionType: 'general', year: 2024,
    keyPromises: ['Right to Apprenticeship for youth', 'Nationwide socio-economic caste census', 'Legal guarantee on MSP for farmers', 'Expanded public healthcare spending'],
    focusSectors: ['Health', 'Education', 'Agriculture', 'Employment'],
    summary: 'Emphasizes social welfare schemes, employment guarantees, farmer support, and expanded public healthcare.'
  },
  {
    party: 'AAP', state: 'All India', electionType: 'general', year: 2024,
    keyPromises: ['Free baseline electricity & water', 'Mohalla clinics nationwide', 'Free public schooling reforms', 'Anti-corruption & clean governance'],
    focusSectors: ['Education', 'Health', 'Utilities', 'Governance'],
    summary: 'Emphasizes free basic utilities, community healthcare clinics, public education reform, and clean governance.'
  },

  // ── State / Regional Party Manifestos (2021–2025 Assembly Elections) ──
  {
    party: 'TDP', state: 'Andhra Pradesh', electionType: 'state', year: 2024,
    keyPromises: ['20 lakh youth jobs (Yuva Galam)', 'Free RTC bus travel for women', 'Complete Polavaram irrigation project', 'Skill census & IT hubs expansion'],
    focusSectors: ['Employment', 'Infrastructure', 'Agriculture', 'Women Welfare'],
    summary: 'Super Six welfare guarantees combined with Amaravati capital development and industrial investment.'
  },
  {
    party: 'YSRCP', state: 'Andhra Pradesh', electionType: 'state', year: 2024,
    keyPromises: ['Continuation of Navaratnalu DBT schemes', 'Three-capital decentralized growth', 'Upgrading government schools & hospitals', 'Farmer input subsidies (Rythu Bharosa)'],
    focusSectors: ['Social Welfare', 'Health', 'Education', 'Agriculture'],
    summary: 'Direct benefit transfer welfare continuity with focus on education, village secretariats, and healthcare.'
  },
  {
    party: 'JSP', state: 'Andhra Pradesh', electionType: 'state', year: 2024,
    keyPromises: ['Support for tenant farmers', 'Youth entrepreneurship grants', 'Drinking water & rural roads', 'Clean & accountable administration'],
    focusSectors: ['Youth', 'Agriculture', 'Governance', 'Infrastructure'],
    summary: 'Allied NDA platform emphasizing youth empowerment, transparent governance, and agrarian stability.'
  },
  {
    party: 'AIUDF', state: 'Assam', electionType: 'state', year: 2021,
    keyPromises: ['Minority & rural education scholarships', 'Flood control infrastructure', 'Healthcare centers in char areas', 'Protection of agricultural livelihoods'],
    focusSectors: ['Education', 'Health', 'Agriculture', 'Social Welfare'],
    summary: 'Focuses on inclusive rural development, flood mitigation, and community welfare across Assam.'
  },
  {
    party: 'RJD', state: 'Bihar', electionType: 'state', year: 2025,
    keyPromises: ['10 lakh government job recruitment drive', 'MSP guarantee & agro-processing hubs', 'Modernization of district hospitals', 'Pension hike for elderly & widows'],
    focusSectors: ['Employment', 'Agriculture', 'Health', 'Social Welfare'],
    summary: 'Job-led growth agenda paired with social justice and rural infrastructure upgrades in Bihar.'
  },
  {
    party: 'JD(U)', state: 'Bihar', electionType: 'state', year: 2025,
    keyPromises: ['Saat Nischay Part-3 youth & women programs', 'Rural road & electricity reliability', 'Student credit card expansion', 'Dairy & food-processing clusters'],
    focusSectors: ['Infrastructure', 'Education', 'Women Welfare', 'Agriculture'],
    summary: 'Balanced governance model targeting law-and-order, rural connectivity, and women empowerment.'
  },
  {
    party: 'JMM', state: 'Jharkhand', electionType: 'state', year: 2024,
    keyPromises: ['Maiya Samman monthly assistance for women', 'Tribal land rights & forest produce MSP', 'Local youth employment reservation', '200 units free domestic electricity'],
    focusSectors: ['Tribal Welfare', 'Women Welfare', 'Employment', 'Utilities'],
    summary: 'Protects tribal rights and social welfare while expanding healthcare and women financial security.'
  },
  {
    party: 'JD(S)', state: 'Karnataka', electionType: 'state', year: 2023,
    keyPromises: ['Pancharatna Yatra 5-point development', 'Farmer loan waivers & free power', 'Model schools & healthcare in every hobli', 'Housing for landless families'],
    focusSectors: ['Agriculture', 'Education', 'Health', 'Housing'],
    summary: 'Regional agrarian platform focusing on rural healthcare, education, and farmer debt relief.'
  },
  {
    party: 'CPI(M)', state: 'Kerala', electionType: 'state', year: 2021,
    keyPromises: ['Knowledge economy & IT corridor jobs', 'Strengthening public hospitals & schools', 'Universal housing (LIFE Mission)', 'Social security pensions hike'],
    focusSectors: ['Health', 'Education', 'Social Welfare', 'Technology'],
    summary: 'LDF continuity model emphasizing public welfare, human development, and knowledge-based growth.'
  },
  {
    party: 'SHS', state: 'Maharashtra', electionType: 'state', year: 2024,
    keyPromises: ['Ladki Bahin scheme expansion', 'Urban metro & expressway projects', 'Farmer electricity bill waiver', 'Marathi cultural & heritage preservation'],
    focusSectors: ['Infrastructure', 'Women Welfare', 'Agriculture', 'Culture'],
    summary: 'Focuses on Maharashtra infrastructure acceleration, women financial support, and farmer relief.'
  },
  {
    party: 'NCP', state: 'Maharashtra', electionType: 'state', year: 2024,
    keyPromises: ['Irrigation & cooperative sector revival', 'Youth skill centers & startup funding', 'Women self-help group low-interest loans', 'Affordable urban housing'],
    focusSectors: ['Agriculture', 'Cooperative Economy', 'Youth', 'Housing'],
    summary: 'Prioritizes cooperative agriculture, rural credit access, and metropolitan development.'
  },
  {
    party: 'NPP', state: 'Meghalaya', electionType: 'state', year: 2023,
    keyPromises: ['1000 MW green energy & rural power', 'Tourism & agri-entrepreneurship hubs', 'Improved hill road connectivity', 'Youth sports & skill academies'],
    focusSectors: ['Infrastructure', 'Tourism', 'Energy', 'Youth'],
    summary: 'Northeast growth vision centered on connectivity, sustainable tourism, and youth livelihoods.'
  },
  {
    party: 'UDP', state: 'Meghalaya', electionType: 'state', year: 2023,
    keyPromises: ['Indigenous cultural & land protection', 'Decentralized district development funds', 'Healthcare upgrades in remote hills', 'Border trade facilitation'],
    focusSectors: ['Governance', 'Health', 'Culture', 'Economy'],
    summary: 'Advocates regional autonomy, transparent governance, and improved hill infrastructure.'
  },
  {
    party: 'ZPM', state: 'Mizoram', electionType: 'state', year: 2023,
    keyPromises: ['Handholding policy for farmers & startups', 'Anti-corruption administrative reforms', 'Reliable water supply & road upgrades', 'Quality government school modernization'],
    focusSectors: ['Governance', 'Agriculture', 'Education', 'Infrastructure'],
    summary: 'Reformist regional agenda prioritizing clean administration and agricultural market support.'
  },
  {
    party: 'MNF', state: 'Mizoram', electionType: 'state', year: 2023,
    keyPromises: ['SEDP family livelihood support grants', 'Border infrastructure & bamboo economy', 'Expanded healthcare insurance coverage', 'Youth sports excellence'],
    focusSectors: ['Social Welfare', 'Agriculture', 'Health', 'Sports'],
    summary: 'Focuses on family-level socio-economic development and cultural preservation in Mizoram.'
  },
  {
    party: 'NDPP', state: 'Nagaland', electionType: 'state', year: 2023,
    keyPromises: ['Peace & economic development framework', 'Youth startup & skill incubation', 'Tourism & organic farming promotion', 'All-weather rural road connectivity'],
    focusSectors: ['Peace & Governance', 'Infrastructure', 'Tourism', 'Youth'],
    summary: 'Regional development alliance focused on stability, connectivity, and entrepreneurship.'
  },
  {
    party: 'BJD', state: 'Odisha', electionType: 'state', year: 2024,
    keyPromises: ['BSKY universal healthcare expansion', 'Zero-interest loans for Mission Shakti SHGs', 'Global sports & industrial corridor hubs', 'Disaster-resilient coastal infrastructure'],
    focusSectors: ['Health', 'Women Welfare', 'Sports', 'Infrastructure'],
    summary: 'Odisha model focusing on disaster management, women SHGs, healthcare, and industrial investment.'
  },
  {
    party: 'AINRC', state: 'Puducherry', electionType: 'state', year: 2021,
    keyPromises: ['UT statehood demand & fiscal autonomy', 'Coastal tourism & port modernization', 'Revival of closed public mills', 'Monthly welfare pension increases'],
    focusSectors: ['Tourism', 'Governance', 'Employment', 'Social Welfare'],
    summary: 'Prioritizes Puducherry administrative autonomy, tourism jobs, and public welfare expansion.'
  },
  {
    party: 'SAD', state: 'Punjab', electionType: 'state', year: 2022,
    keyPromises: ['Guaranteed MSP for diversified crops', 'Subsidized power for MSMEs & farmers', 'New industrial parks & youth jobs', 'Heritage & rural infrastructure upgrades'],
    focusSectors: ['Agriculture', 'Industry', 'Employment', 'Culture'],
    summary: 'Agrarian and federal-rights platform targeting farmer prosperity and Punjabi industrial revival.'
  },
  {
    party: 'DMK', state: 'Tamil Nadu', electionType: 'state', year: 2021,
    keyPromises: ['Kalaignar Magalir Urimai monthly grant', 'Free city bus travel for women', 'Expanding IT/EV manufacturing corridors', 'State education & medical seat protections'],
    focusSectors: ['Social Justice', 'Education', 'Manufacturing', 'Women Welfare'],
    summary: 'Dravidian model blending social justice welfare with high-tech manufacturing and urban transit.'
  },
  {
    party: 'AIADMK', state: 'Tamil Nadu', electionType: 'state', year: 2021,
    keyPromises: ['Amma Canteens & healthcare expansion', 'Household appliances & pension support', 'Metro expansion across Tier-2 cities', 'Industrial investment incentives'],
    focusSectors: ['Social Welfare', 'Health', 'Infrastructure', 'Economy'],
    summary: 'Welfare-centric governance supporting urban infrastructure, women safety, and small industries.'
  },
  {
    party: 'BRS', state: 'Telangana', electionType: 'state', year: 2023,
    keyPromises: ['Rythu Bandhu enhanced farm investment', 'Mission Bhagiratha drinking water', '24x7 power & IT corridor expansion', 'Affordable double-bedroom housing'],
    focusSectors: ['Agriculture', 'Water & Power', 'Technology', 'Housing'],
    summary: 'Telangana growth blueprint combining irrigation projects, IT hubs, and direct farmer support.'
  },
  {
    party: 'TMP', state: 'Tripura', electionType: 'state', year: 2023,
    keyPromises: ['Greater Tipraland constitutional safeguard', 'Indigenous language & education rights', 'Healthcare access in ADC hill areas', 'Rural road & telecom connectivity'],
    focusSectors: ['Tribal Rights', 'Education', 'Health', 'Infrastructure'],
    summary: 'Advocates constitutional rights, empowerment, and development equity for Tripura tribal regions.'
  },
  {
    party: 'SP', state: 'Uttar Pradesh', electionType: 'state', year: 2022,
    keyPromises: ['Old Pension Scheme restoration', '300 units free domestic electricity', 'Expressway & mandi network for farmers', 'Caste census & youth recruitment'],
    focusSectors: ['Social Welfare', 'Agriculture', 'Employment', 'Utilities'],
    summary: 'Socialist agenda emphasizing farmer income, youth jobs, public pensions, and inclusive growth.'
  },
  {
    party: 'BSP', state: 'Uttar Pradesh', electionType: 'state', year: 2022,
    keyPromises: ['Strict law-and-order administration', 'Social equity & reservation protection', 'Government job drives & urban housing', 'Support for rural artisans & small traders'],
    focusSectors: ['Law & Order', 'Social Justice', 'Employment', 'Housing'],
    summary: 'Focuses on social justice, disciplined governance, and equal economic opportunity.'
  },
  {
    party: 'AITC', state: 'West Bengal', electionType: 'state', year: 2021,
    keyPromises: ['Lakshmir Bhandar basic income for women', 'Duare Sarkar doorstep welfare delivery', 'Swasthya Sathi universal health card', 'Student Credit Card for higher education'],
    focusSectors: ['Women Welfare', 'Health', 'Education', 'Social Welfare'],
    summary: 'People-centric welfare model expanding doorstep governance, health coverage, and women empowerment.'
  },
  {
    party: 'JKNC', state: 'Jammu & Kashmir', electionType: 'state', year: 2024,
    keyPromises: ['Restoration of J&K statehood', '200 units free electricity & clean water', '1 lakh youth government job vacancies', 'Revival of tourism & horticulture exports'],
    focusSectors: ['Governance', 'Employment', 'Tourism', 'Utilities'],
    summary: 'Focuses on democratic representation, youth employment, and economic revival of Jammu & Kashmir.'
  },
  {
    party: 'SKM', state: 'Sikkim', electionType: 'state', year: 2024,
    keyPromises: ['Organic farming & eco-tourism expansion', 'Regularization of temporary employees', 'Improved hill highway & health clinics', 'Financial aid for mothers & students'],
    focusSectors: ['Environment', 'Tourism', 'Health', 'Employment'],
    summary: 'Sustainable Himalayan development vision balancing organic agriculture and community welfare.'
  },
  {
    party: 'SDF', state: 'Sikkim', electionType: 'state', year: 2024,
    keyPromises: ['Green economy & youth self-employment', 'Universal quality healthcare upgrades', 'Protection of old laws & local rights', 'Modernized public education'],
    focusSectors: ['Environment', 'Health', 'Education', 'Governance'],
    summary: 'Advocates inclusive green growth, employment protection, and heritage preservation in Sikkim.'
  },
  {
    party: 'NPEP', state: 'Arunachal Pradesh', electionType: 'state', year: 2024,
    keyPromises: ['Hydropower & border road development', 'Rural healthcare & digital education', 'Indigenous cultural preservation', 'Youth entrepreneurship grants'],
    focusSectors: ['Infrastructure', 'Energy', 'Education', 'Culture'],
    summary: 'Regional focus on Northeast connectivity, clean energy, and local economic opportunity.'
  }
];

const INDIAN_SECTOR_DATA = [
  // ── All India Multi-Year Sector Indicators (2020–2025) ──
  { year: 2020, state: 'All India', sector: 'GDP', indicatorName: 'GDP Growth Rate', value: -5.8, unit: '%', rulingParty: 'BJP' },
  { year: 2021, state: 'All India', sector: 'GDP', indicatorName: 'GDP Growth Rate', value: 9.7, unit: '%', rulingParty: 'BJP' },
  { year: 2022, state: 'All India', sector: 'GDP', indicatorName: 'GDP Growth Rate', value: 7.0, unit: '%', rulingParty: 'BJP' },
  { year: 2023, state: 'All India', sector: 'GDP', indicatorName: 'GDP Growth Rate', value: 8.2, unit: '%', rulingParty: 'BJP' },
  { year: 2024, state: 'All India', sector: 'GDP', indicatorName: 'GDP Growth Rate', value: 7.8, unit: '%', rulingParty: 'BJP' },
  { year: 2025, state: 'All India', sector: 'GDP', indicatorName: 'GDP Growth Rate', value: 6.9, unit: '%', rulingParty: 'BJP' },

  { year: 2020, state: 'All India', sector: 'Health', indicatorName: 'Life Expectancy at Birth', value: 69.8, unit: 'years', rulingParty: 'BJP' },
  { year: 2022, state: 'All India', sector: 'Health', indicatorName: 'Life Expectancy at Birth', value: 70.2, unit: 'years', rulingParty: 'BJP' },
  { year: 2024, state: 'All India', sector: 'Health', indicatorName: 'Life Expectancy at Birth', value: 70.9, unit: 'years', rulingParty: 'BJP' },
  { year: 2020, state: 'All India', sector: 'Health', indicatorName: 'Infant Mortality Rate', value: 28.0, unit: 'per 1000 births', rulingParty: 'BJP' },
  { year: 2022, state: 'All India', sector: 'Health', indicatorName: 'Infant Mortality Rate', value: 25.5, unit: 'per 1000 births', rulingParty: 'BJP' },
  { year: 2024, state: 'All India', sector: 'Health', indicatorName: 'Infant Mortality Rate', value: 23.8, unit: 'per 1000 births', rulingParty: 'BJP' },

  { year: 2020, state: 'All India', sector: 'Education', indicatorName: 'Literacy Rate', value: 75.8, unit: '%', rulingParty: 'BJP' },
  { year: 2022, state: 'All India', sector: 'Education', indicatorName: 'Literacy Rate', value: 77.7, unit: '%', rulingParty: 'BJP' },
  { year: 2024, state: 'All India', sector: 'Education', indicatorName: 'Literacy Rate', value: 79.4, unit: '%', rulingParty: 'BJP' },
  { year: 2025, state: 'All India', sector: 'Education', indicatorName: 'Literacy Rate', value: 80.2, unit: '%', rulingParty: 'BJP' },

  { year: 2020, state: 'All India', sector: 'Employment', indicatorName: 'Unemployment Rate', value: 7.1, unit: '%', rulingParty: 'BJP' },
  { year: 2021, state: 'All India', sector: 'Employment', indicatorName: 'Unemployment Rate', value: 5.98, unit: '%', rulingParty: 'BJP' },
  { year: 2022, state: 'All India', sector: 'Employment', indicatorName: 'Unemployment Rate', value: 4.1, unit: '%', rulingParty: 'BJP' },
  { year: 2023, state: 'All India', sector: 'Employment', indicatorName: 'Unemployment Rate', value: 3.4, unit: '%', rulingParty: 'BJP' },
  { year: 2024, state: 'All India', sector: 'Employment', indicatorName: 'Unemployment Rate', value: 3.2, unit: '%', rulingParty: 'BJP' },
  { year: 2025, state: 'All India', sector: 'Employment', indicatorName: 'Unemployment Rate', value: 3.1, unit: '%', rulingParty: 'BJP' },

  { year: 2020, state: 'All India', sector: 'Infrastructure', indicatorName: 'National Highways Length (000 km)', value: 132.5, unit: 'thousand km', rulingParty: 'BJP' },
  { year: 2022, state: 'All India', sector: 'Infrastructure', indicatorName: 'National Highways Length (000 km)', value: 141.2, unit: 'thousand km', rulingParty: 'BJP' },
  { year: 2024, state: 'All India', sector: 'Infrastructure', indicatorName: 'National Highways Length (000 km)', value: 146.1, unit: 'thousand km', rulingParty: 'BJP' },
  { year: 2025, state: 'All India', sector: 'Infrastructure', indicatorName: 'National Highways Length (000 km)', value: 149.4, unit: 'thousand km', rulingParty: 'BJP' },

  // ── State-Wise Sector Growth Data ──
  { year: 2021, state: 'Maharashtra', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 9.1, unit: '%', rulingParty: 'MVA/BJP-SHS' },
  { year: 2023, state: 'Maharashtra', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 7.6, unit: '%', rulingParty: 'BJP-SHS' },
  { year: 2025, state: 'Maharashtra', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 7.9, unit: '%', rulingParty: 'BJP-SHS-NCP' },

  { year: 2021, state: 'Karnataka', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 9.5, unit: '%', rulingParty: 'BJP' },
  { year: 2023, state: 'Karnataka', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.1, unit: '%', rulingParty: 'INC' },
  { year: 2025, state: 'Karnataka', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.4, unit: '%', rulingParty: 'INC' },

  { year: 2021, state: 'Tamil Nadu', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.0, unit: '%', rulingParty: 'DMK' },
  { year: 2023, state: 'Tamil Nadu', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.3, unit: '%', rulingParty: 'DMK' },
  { year: 2025, state: 'Tamil Nadu', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.6, unit: '%', rulingParty: 'DMK' },

  { year: 2021, state: 'Uttar Pradesh', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 6.5, unit: '%', rulingParty: 'BJP' },
  { year: 2023, state: 'Uttar Pradesh', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.0, unit: '%', rulingParty: 'BJP' },
  { year: 2025, state: 'Uttar Pradesh', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.5, unit: '%', rulingParty: 'BJP' },

  { year: 2021, state: 'Gujarat', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.7, unit: '%', rulingParty: 'BJP' },
  { year: 2023, state: 'Gujarat', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 8.9, unit: '%', rulingParty: 'BJP' },
  { year: 2025, state: 'Gujarat', sector: 'GDP', indicatorName: 'GSDP Growth Rate', value: 9.2, unit: '%', rulingParty: 'BJP' },

  { year: 2021, state: 'Delhi', sector: 'Education', indicatorName: 'Government School Pass %', value: 92.4, unit: '%', rulingParty: 'AAP' },
  { year: 2023, state: 'Delhi', sector: 'Education', indicatorName: 'Government School Pass %', value: 97.0, unit: '%', rulingParty: 'AAP' },
  { year: 2025, state: 'Delhi', sector: 'Education', indicatorName: 'Government School Pass %', value: 97.4, unit: '%', rulingParty: 'BJP' },

  { year: 2021, state: 'Delhi', sector: 'Health', indicatorName: 'Mohalla Clinics Operational', value: 480, unit: 'count', rulingParty: 'AAP' },
  { year: 2023, state: 'Delhi', sector: 'Health', indicatorName: 'Mohalla Clinics Operational', value: 519, unit: 'count', rulingParty: 'AAP' },
  { year: 2025, state: 'Delhi', sector: 'Health', indicatorName: 'Mohalla Clinics Operational', value: 530, unit: 'count', rulingParty: 'BJP' },

  { year: 2021, state: 'Kerala', sector: 'Health', indicatorName: 'Life Expectancy at Birth', value: 75.2, unit: 'years', rulingParty: 'CPI(M)' },
  { year: 2024, state: 'Kerala', sector: 'Health', indicatorName: 'Life Expectancy at Birth', value: 75.8, unit: 'years', rulingParty: 'CPI(M)' },

  { year: 2021, state: 'West Bengal', sector: 'Infrastructure', indicatorName: 'Rural Roads Built (km, 000s)', value: 36.2, unit: 'thousand km', rulingParty: 'AITC' },
  { year: 2024, state: 'West Bengal', sector: 'Infrastructure', indicatorName: 'Rural Roads Built (km, 000s)', value: 43.8, unit: 'thousand km', rulingParty: 'AITC' }
];

module.exports = { INDIAN_ELECTION_HISTORY, INDIAN_MANIFESTOS, INDIAN_SECTOR_DATA };
