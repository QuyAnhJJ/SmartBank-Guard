# Demo Scenarios

- Normal: receiver `1000000201`, amount `2000000`, device `device-known-001`, expected `APPROVE`.
- OTP: receiver `1000000201`, amount `20000000`, device `device-new-001`, expected `REQUIRE_OTP`; demo OTP is `123456`.
- Hold: receiver `1000000202`, amount `80000000`, city `Da Nang`, expected `HOLD`.
- Block: receiver `1000000999`, amount `100000000`, expected `BLOCK`.
- Velocity: submit several transfers quickly from the transfer page or API; recent-frequency features raise the score.
