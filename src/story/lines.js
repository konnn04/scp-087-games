// Every spoken line: id -> [speaker, english, vietnamese, (optional) text sent to TTS]
// speakers: doc = Dr. at Control (radio) · fake = the voice that is NOT Control · hale = guard
//           tech = technician · d9884 = Exploration III subject · child = the source
// The story: D-7714 asked to go down. D-9884, lost in Exploration III, is June, their little sister. The crying is June as a
// child: the thing uses whichever voice you cannot walk away from. The doctor is the one who told June to turn around. Hale once
// heard knocking and was ordered to leave it. Four slow knocks was the siblings' signal through a bedroom wall: I'm still here.
// June calls the player "Hai" in Vietnamese (eldest sibling), which fits any player.
// The real doctor uses contractions. The other one never does. Nobody tells the player.
export const LINES = {
  // ── PROLOGUE ───────────────────────────────────────────────
  p01: ['doc', 'This is Control. State your designation for the recording, please.', 'Trung tâm nghe đây. Đọc mã số của cậu để ghi hình.'],
  p02: ['doc', "You asked for this assignment. In eleven years, nobody has ever asked. You understand I can't promise you'll find her.", 'Cậu tự xin nhận chuyến này. Mười một năm nay chưa có ai tự xin cả. Cậu hiểu là tôi không dám hứa sẽ tìm được cô ấy, đúng không?'],
  p03: ['doc', "I'll be in your ear the whole way down. Mine is the only voice you'll hear.", 'Tôi sẽ ở trong tai nghe của cậu suốt đường xuống. Cậu sẽ chỉ nghe thấy một giọng duy nhất, là giọng tôi.'],
  p04: ['tech', "Hold still. Almost... okay. You're live.", 'Đứng yên nào. Sắp xong... rồi. Lên hình rồi đấy.'],
  p05: ['tech', "It's the same kind your sister wore. Hers is still recording, you know. Sorry. I shouldn't have said that.", 'Loại này giống cái em gái cậu từng đeo. Cái của cô ấy tới giờ vẫn còn đang ghi. Xin lỗi, đáng ra tôi không nên nói chuyện đó.'],
  p06: ['doc', "Walk to the end of the hallway. There's a flood lamp and a pack of lights on the table. They're yours.", 'Đi tới cuối hành lang. Trên bàn có đèn pha và một ba lô đèn nhỏ. Cậu cầm theo đi.'],
  p07: ['hale', "So you're seven seven one four. I'm Hale. I opened this door for your sister. She said thank you. Nobody ever says thank you.", 'Vậy ra cậu là 7714. Tôi là Hale. Chính tôi đã mở cánh cửa này cho em gái cậu. Cô bé còn nói cảm ơn. Ở đây có ai cảm ơn bao giờ đâu.', "So you're seven, seven, one, four. I'm Hale. I opened this door for your sister. She said thank you. Nobody ever says thank you."],
  p08: ['hale', "Sign says it's a janitor's closet. Eleven years I've stood here. Never once seen a janitor.", 'Biển ghi là kho lao công. Tôi đứng đây mười một năm rồi, chưa thấy ông lao công nào hết.'],
  p09: ['hale', "Two. One ran out. One got carried out. Your sister would've made three.", 'Hai. Một người chạy ra, một người được khiêng ra. Thêm em cậu nữa thì là ba.'],
  p10: ['hale', 'Yeah. She went quiet too, right about here.', 'Ừ. Tới chỗ này thì cô bé cũng im lặng y như vậy.'],
  p11: ['doc', 'Turn the lamp on, and point it back down the hallway.', 'Bật đèn lên, rồi chiếu ngược về phía hành lang.'],
  p12: ['doc', 'Thank you. The lamp is working properly. Remember how far that light reached.', 'Cảm ơn. Đèn hoạt động tốt. Hãy nhớ kỹ ánh sáng vừa rồi chiếu được bao xa.'],
  p13: ['hale', 'Listen. When you come back up, knock four times. Slow. Your sister said you two used to do that, through the bedroom wall. You knock, I open. Okay?', 'Nghe này. Lúc quay lên thì gõ bốn tiếng. Gõ chậm thôi. Em cậu kể hồi nhỏ hai đứa hay gõ qua vách phòng ngủ như vậy. Cậu gõ là tôi mở. Nhớ chưa?'],
  p14: ['doc', 'All right, Hale. Open it.', 'Được rồi, Hale. Mở cửa đi.'],
  p15: ['doc', 'Step onto the first platform, please.', 'Mời bước vào chiếu nghỉ đầu tiên.'],

  // ── PART I ─────────────────────────────────────────────────
  a01: ['doc', 'Shine your lamp down the stairs. How many steps can you see?', 'Chiếu đèn xuống cầu thang. Cậu thấy được bao nhiêu bậc?'],
  a02: ['doc', 'Nine. Everyone sees nine. Please continue to the first landing.', 'Chín. Ai xuống đây cũng chỉ thấy chín bậc. Mời đi tiếp tới chiếu nghỉ thứ nhất.'],
  a03: ['doc', "You can. The door's right behind you. But then she stays where she is. Please, continue.", 'Được thôi. Cửa ngay sau lưng cậu đấy. Nhưng nếu vậy thì cô ấy sẽ mãi ở dưới đó. Mời đi tiếp.'],
  a04: ['doc', 'Reason for stopping?', 'Sao cậu dừng lại?'],
  a05: ['doc', "We're not getting any crying on our end. Only your footsteps. Put a light on the wall, please. It'll give you something to come back to.", 'Bên tôi không nghe thấy tiếng khóc nào cả. Chỉ có tiếng bước chân của cậu thôi. Gắn một chiếc đèn lên tường đi. Để lúc về còn có cái mà tìm.'],
  a05b: ['doc', "All right. If you do hear something, tell me. Put a light on the wall, please. It'll give you something to come back to.", 'Được rồi. Có nghe thấy gì thì cứ nói với tôi. Gắn một chiếc đèn lên tường đi. Để lúc về còn có cái mà tìm.'],
  a06: ['doc', 'Now, turn off your flood lamp.', 'Bây giờ hãy tắt đèn pha đi.'],
  a07: ['doc', 'Thank you. You may turn it back on. Attach one light at every landing, and keep going down until you notice anything unusual.', 'Cảm ơn. Cậu bật đèn lại được rồi. Tới mỗi chiếu nghỉ thì gắn một chiếc đèn, và cứ đi xuống cho tới khi thấy điều gì bất thường.'],
  a08: ['doc', 'I can hear her now too. A child. About two hundred meters below you. It was two hundred meters for the others as well.', 'Giờ tôi cũng nghe thấy rồi. Tiếng một đứa trẻ, cách cậu khoảng hai trăm mét bên dưới. Mấy người trước cũng nghe thấy ở đúng hai trăm mét.'],
  a17: ['doc', 'Your sister counted the steps out loud, the whole way down. I got used to the sound of it.', 'Em gái cậu vừa đi vừa đếm thành tiếng từng bậc, suốt cả đường xuống. Nghe riết rồi tôi quen.'],
  a18: ['doc', "Yes. It was me. We'll talk about it when you're back up here. Please continue.", 'Phải. Là tôi. Chuyện đó để lên đây rồi nói. Mời đi tiếp.'],
  a18b: ['doc', "...I shouldn't have brought it up. Please continue.", '...Đáng ra tôi không nên nhắc. Mời đi tiếp.', "I shouldn't have brought it up. Please continue."],
  a09: ['doc', 'How many steps was that flight?', 'Đoạn cầu thang vừa rồi có bao nhiêu bậc?'],
  a10: ['doc', "It's always thirteen. She got thirteen every time. Keep counting for me.", 'Lúc nào cũng là mười ba. Lần nào cô ấy cũng đếm ra mười ba. Cứ đếm tiếp cho tôi nghe.'],
  a11: ['doc', 'Look back up the stairs. Can you see your last light?', 'Nhìn ngược lên trên. Cậu còn thấy chiếc đèn vừa gắn không?'],
  a12: ['doc', "That light is still drawing power... Something is standing in front of it. Please continue.", 'Chiếc đèn đó vẫn đang sáng... Có thứ gì đó đang đứng chắn trước nó. Mời đi tiếp.'],
  a13: ['doc', "You missed a landing. That's been noted.", 'Cậu bỏ sót một chiếu nghỉ rồi. Chúng tôi đã ghi lại.'],
  a14: ['doc', 'Please continue.', 'Mời đi tiếp.'],
  a15: ['doc', 'Reason for stopping? Please continue down.', 'Sao cậu dừng lại? Mời đi xuống tiếp.'],
  a16: ['doc', "You're going the wrong way. Please continue down.", 'Cậu đi ngược đường rồi. Mời quay xuống.'],

  // ── REFUSAL ────────────────────────────────────────────────
  r01: ['doc', "All right. ...For what it's worth, I'd have knocked too.", 'Thôi được. ...Nói thật, là tôi thì tôi cũng gõ cửa.', "All right. For what it's worth, I'd have knocked too."],
  r02: ['hale', "There you are. Come on. Out. You don't owe anybody this.", 'Ra rồi đấy à. Nào, ra đi. Cậu có nợ gì ai đâu.'],

  // ── PART II ────────────────────────────────────────────────
  b01: ['doc', 'This is the seventeenth landing. There should be a stain on the floor. Describe it for me.', 'Đây là chiếu nghỉ thứ mười bảy. Trên sàn hẳn phải có một vết ố. Tả lại cho tôi nghe.'],
  b02: ['doc', '...It should have been dry for months.', '...Đáng lẽ nó phải khô từ mấy tháng trước rồi.', 'It should have been dry for months.'],
  b03: ['doc', "The second subject lay on that spot for fourteen minutes, with something standing over him. He used to write poetry. He hasn't said a word since.", 'Người thứ hai đã nằm đúng chỗ đó mười bốn phút, có thứ gì đó đứng ngay phía trên. Trước đây anh ta hay làm thơ. Từ hôm đó thì không nói một lời nào nữa.'],
  b04: ['doc', "That's one of ours. He put up eighty-nine of them, so he could find his way home. We never found a single one.", 'Đèn đó là của chúng tôi. Anh ta gắn cả thảy tám mươi chín chiếc để biết đường về. Vậy mà chúng tôi chưa tìm lại được chiếc nào.'],
  b05: ['doc', 'How many steps was that one?', 'Đoạn vừa rồi có bao nhiêu bậc?'],
  b06: ['doc', 'Our footage shows thirteen.', 'Trên hình của chúng tôi thì có mười ba bậc.'],
  b07: ['doc', 'Your pedometer recorded fourteen.', 'Máy đếm bước của cậu lại ghi mười bốn.'],
  b08: ['doc', 'Your heart rate just doubled. Talk to me. What did you see?', 'Nhịp tim cậu vừa tăng gấp đôi. Nói với tôi đi. Cậu thấy gì vậy?'],
  b09: ['doc', "There's nothing on our footage. ...June told me the same thing. I told her there was nothing there, either. Please continue.", 'Trên hình không có gì cả. ...June cũng từng nói với tôi y như vậy. Tôi cũng đã bảo cô ấy là không có gì. Mời đi tiếp.', "There's nothing on our footage. June told me the same thing. I told her there was nothing there, either. Please continue."],

  // ── PART III: the landing that repeats ─────────────────────
  d01: ['doc', "Stop there. That's landing thirty-three. You passed landing thirty-three four minutes ago.", 'Dừng lại. Đây là chiếu nghỉ ba mươi ba. Bốn phút trước cậu đã đi qua chiếu nghỉ ba mươi ba rồi.'],
  d02: ['doc', "Look at it carefully. The number. The notice. The light. The chair, and what's on it. The drain. Remember all of it.", 'Nhìn cho thật kỹ. Con số. Tờ thông báo. Chiếc đèn. Cái ghế và thứ đặt trên đó. Nắp cống. Nhớ hết tất cả.'],
  d03: ['doc', "If the next one is exactly the same, go down. If anything is different, turn around and go back up. Don't accept a wrong one.", 'Nếu chiếu nghỉ tiếp theo giống hệt thì đi xuống. Nếu có bất cứ điểm nào khác thì quay lại, đi lên. Đừng bước qua một chiếu nghỉ sai.'],
  d04: ['doc', 'Good. And again.', 'Tốt. Làm lại lần nữa.'],
  d05: ['doc', "No... That wasn't the same landing. Start again.", 'Không... Đó không phải chiếu nghỉ cũ. Làm lại từ đầu.', "No. That wasn't the same landing. Start again."],
  d06: ['doc', 'Nothing had changed on that one. Start again.', 'Chiếu nghỉ đó có gì khác đâu. Làm lại từ đầu.'],
  d07: ['fake', 'This one is correct. Please continue down.', 'Chiếu nghỉ này đúng rồi. Mời tiếp tục đi xuống.'],
  d08: ['doc', 'Who told you that one was correct?', 'Ai bảo cậu chiếu nghỉ đó đúng?'],
  d09: ['doc', "Thirty-four. Telemetry's moving again. Whatever that was... it let you through.", 'Ba mươi bốn. Số liệu lại chạy rồi. Dù đó là thứ gì... thì nó cũng đã để cậu đi qua.'],
  d10: ['doc', "Good. It's running out of mistakes.", 'Tốt. Nó sắp hết chỗ để sai rồi.'],

  // ── PART V: dead air ───────────────────────────────────────
  g01: ['fake', 'You are doing very well. Your sister is waiting for you. Please continue down.', 'Cậu đang làm rất tốt. Em gái cậu đang đợi cậu. Mời tiếp tục đi xuống.'],
  g02: ['fake', 'Turn your lamp on. We cannot see you.', 'Hãy bật đèn lên. Chúng tôi không nhìn thấy cậu.'],
  g03: ['fake', 'You have stopped breathing. Are you all right?', 'Cậu vừa ngừng thở. Cậu có ổn không?'],
  g04: ['fake', 'There is no door on this landing.', 'Chiếu nghỉ này không có cánh cửa nào cả.'],

  // ── PART VI: B-113 ─────────────────────────────────────────
  j01: ['fake', 'Seven seven one four. You are not on the plan. Return to the stairs.', '7714. Cậu đang ở nơi không có trên sơ đồ. Hãy quay lại cầu thang.', 'Seven, seven, one, four. You are not on the plan. Return to the stairs.'],
  j02: ['fake', 'Room one one five is not part of this exploration.', 'Phòng 115 không thuộc phạm vi thám hiểm.', 'Room, one, one, five, is not part of this exploration.'],
  j03: ['fake', 'Leave it running.', 'Cứ để nó chạy.'],
  j04: ['hale', "Hello? Who is this? This phone's been dead for years.", 'Alô? Ai đấy? Cái máy này hỏng mấy năm nay rồi mà.'],
  j05: ['hale', "Seven seven one four? No. No, the doc lost you at fifty-one. He's been calling you for two hours.", '7714 á? Không. Không thể nào. Bác sĩ mất liên lạc với cậu từ tầng năm mươi mốt rồi. Ông ấy gọi cậu suốt hai tiếng nay.', "Seven, seven, one, four? No. No, the doc lost you at fifty-one. He's been calling you for two hours."],
  j06: ['hale', "Listen to me. After your sister went in, I heard knocking. They told me to leave it. So I left it. I'm not doing that twice. You knock, I open.", 'Nghe tôi nói này. Sau khi em cậu vào trong, tôi có nghe tiếng gõ cửa. Họ bảo tôi cứ mặc kệ. Thế là tôi mặc kệ. Tôi không làm vậy lần thứ hai đâu. Cậu cứ gõ, tôi sẽ mở.'],
  j09: ['hale', "Wait. If he lost you two hours ago... then who's been telling you to go", 'Khoan đã. Nếu ông ấy mất liên lạc với cậu từ hai tiếng trước... thì nãy giờ ai bảo cậu đi', "Wait. If he lost you two hours ago, then who's been telling you to go"],
  j07: ['fake', 'The machine was a courtesy. Please continue down.', 'Cái máy đó chỉ là phép lịch sự. Mời tiếp tục đi xuống.'],
  j08: ['fake', 'Leave the camera on.', 'Cứ để camera bật.'],

  // ── PART IV: fifty-one ─────────────────────────────────────
  c01: ['doc', 'This is as far as the first man got. Take a look at the wall.', 'Người đầu tiên chỉ xuống được tới đây. Cậu xem thử bức tường đi.'],
  c02: ['doc', "He saw a face at the bottom of this flight. Then he ran for eighteen minutes and didn't stop once. If you see it, don't run.", 'Anh ta thấy một khuôn mặt ở cuối đoạn cầu thang này. Rồi anh ta chạy một mạch mười tám phút, không dừng lại lần nào. Nếu cậu thấy nó thì đừng chạy.'],
  c03: ['doc', "Turn off your lamp. We need to listen. Don't turn it on until I tell you.", 'Tắt đèn đi. Chúng tôi cần nghe cho rõ. Khi nào tôi bảo thì mới được bật.'],
  c04: ['fake', 'Thank you. You may turn it back on.', 'Cảm ơn. Cậu có thể bật đèn lại.'],
  c05: ['doc', "Seven seven one four... I didn't say that. Leave the lamp off.", '7714... Câu đó không phải tôi nói. Đừng bật đèn.', "Seven, seven, one, four. I didn't say that. Leave the lamp off."],
  c06: ['doc', 'All right. Lamp on. Slowly.', 'Được rồi. Bật đèn lên. Từ từ thôi.'],
  c07: ['fake', 'Is it moving?', 'Nó có cử động không?'],
  c08: ['fake', 'Please approach and further illuminate the entity.', 'Hãy tiến lại gần và chiếu sáng thực thể rõ hơn.'],
  c09: ['fake', 'Thank you. She is not far now. Please continue down.', 'Cảm ơn. Cô ấy ở gần đây thôi. Mời tiếp tục đi xuống.'],
  c10: ['fake', 'Watch the first step.', 'Cẩn thận bậc đầu tiên.'],

  // ── PART IV ────────────────────────────────────────────────
  e01: ['fake', 'There is a hole in this landing. Drop one of your lights into it.', 'Chiếu nghỉ này có một cái hố. Hãy thả một chiếc đèn xuống đó.'],
  e02: ['fake', 'Is that the same light?', 'Có phải vẫn là chiếc đèn đó không?'],
  e03: ['fake', 'There is nobody on this landing. Please continue down.', 'Không có ai ở chiếu nghỉ này cả. Mời tiếp tục đi xuống.'],
  z01: ['d9884', "No. No, you're not here. It's done your voice before.", 'Không. Không phải, Hai đâu có ở đây. Nó giả giọng Hai mấy lần rồi.'],
  z02: ['d9884', 'Four knocks on the wall. What did it mean?', 'Vậy bốn tiếng gõ lên vách nghĩa là gì?'],
  z03: ['d9884', "...It's you. Oh, no. No, why did you come down here?", '...Là Hai thật. Trời ơi. Sao Hai lại xuống đây làm gì?', "It's you. Oh, no. No, why did you come down here?"],
  z03b: ['d9884', 'It never gets that one right, either.', 'Nó cũng chưa bao giờ trả lời đúng câu đó.'],
  z04: ['d9884', 'I only turned around because he told me to. He sounded so kind.', 'Em quay lại chỉ vì ông ấy bảo em quay lại. Giọng ông ấy nghe hiền lắm.'],
  z05: ['d9884', 'It never looked at me. Not once. It looks at the camera.', 'Nó chưa bao giờ nhìn em. Một lần cũng không. Nó nhìn vào camera.'],
  z06: ['d9884', "Somebody is watching this. That's who it wants. It only keeps me so they won't look away.", 'Có người đang xem đoạn phim này. Nó muốn người đó. Nó giữ em lại chỉ để họ không rời mắt đi thôi.'],
  z08: ['d9884', "I can't. You go up. And whatever I say after this... it isn't me.", 'Em không về được đâu. Hai đi lên đi. Còn từ giờ trở đi, em có nói gì... thì cũng không phải là em đâu.', "I can't. You go up. And whatever I say after this, it isn't me."],
  e04: ['doc', "Respond! Seven seven one four, respond! We lost your audio at landing fifty-one. That was two hours ago! Whoever's been talking to you, it isn't me!", 'Trả lời đi! 7714, trả lời đi! Chúng tôi mất tiếng của cậu từ chiếu nghỉ năm mươi mốt. Hai tiếng trước rồi! Nãy giờ ai nói chuyện với cậu thì đó cũng không phải là tôi!', "Respond! Seven, seven, one, four, respond! We lost your audio at landing fifty-one. That was two hours ago! Whoever's been talking to you, it isn't me!"],
  e05: ['fake', 'Please continue down.', 'Mời tiếp tục đi xuống.'],
  e06: ['doc', "I know what I told her. I'm telling you anyway. Turn around, and come back up. Now!", 'Tôi biết ngày đó tôi đã bảo cô ấy làm gì. Nhưng tôi vẫn phải nói. Quay lại, đi lên. Ngay lập tức!'],
  z07: ['d9884', "Don't turn around.", 'Đừng quay lại.'],

  // ── PART V ─────────────────────────────────────────────────
  f01: ['doc', "Seven seven one four. You're on the ninth landing. Don't ask me how.", '7714. Cậu đang ở chiếu nghỉ thứ chín. Đừng hỏi tôi tại sao.', "Seven, seven, one, four. You're on the ninth landing. Don't ask me how."],
  f01b: ['doc', "I told your sister to turn around. I've played that tape every night since. I am not losing both of you. Come up. Hale has the door.", 'Chính tôi đã bảo em gái cậu quay lại. Từ đó đêm nào tôi cũng mở cuộn băng ấy ra nghe. Tôi không để mất cả hai người đâu. Lên đây đi. Hale đang giữ cửa.', "I told your sister to turn around. I've played that tape every night since. I'm not losing both of you. Come up. Hale has the door."],
  f02: ['child', "It's me. I'm down here.", 'Hai ơi. Em ở dưới này.'],
  f03: ['doc', "Keep climbing. It's going to sound just like her. It isn't her.", 'Cứ leo tiếp đi. Nó sẽ nói giống hệt cô ấy. Nhưng đó không phải cô ấy đâu.'],
  f04: ['hale', "Doc? Somebody's knocking.", 'Bác sĩ? Có người đang gõ cửa.'],
  f05: ['doc', "That's not possible. I'm watching the feed. Seven seven one four is on landing four hundred and sixty-nine. Still going down.", 'Không thể nào. Tôi đang xem hình trực tiếp đây. 7714 đang ở chiếu nghỉ bốn trăm sáu mươi chín. Và vẫn đang đi xuống.', "That's not possible. I'm watching the feed. Seven, seven, one, four is on landing four hundred and sixty-nine. Still going down."],
  f06: ['hale', "Four knocks. Slow. That's how I told them to do it.", 'Bốn tiếng. Gõ chậm. Đúng cách tôi đã dặn.'],
  f07: ['doc', 'Step away from the door.', 'Tránh xa cánh cửa ra.'],
  f08: ['hale', "That's what you said the last time. I promised, Doc. I said I'd open it.", 'Lần trước anh cũng bảo vậy. Tôi hứa rồi, bác sĩ. Tôi đã hứa là sẽ mở.'],
  f10: ['doc', "I know you did. But they're on my screen right now, and they're still walking. That isn't them out there.", 'Tôi biết. Nhưng cậu ấy đang ở ngay trên màn hình của tôi, và vẫn còn đang bước xuống. Ngoài đó không phải cậu ấy đâu.'],
  f09: ['doc', "Get the foam. And Hale... don't listen to it.", 'Mang xốp cách âm tới đây. Còn Hale này... đừng nghe nó.', "Get the foam. And Hale, don't listen to it."],
  // ── THE RECORDING ENDS ─────────────────────────────────────
  k01: ['child', 'Where did you go?', 'Hai đi đâu rồi?'],
  k02: ['child', "I can't see you. Why can't I see you?", 'Em không thấy Hai. Sao em không thấy Hai nữa?'],
  k03: ['hale', "Four knocks. Slow. Doc, that's them!", 'Bốn tiếng. Gõ chậm. Bác sĩ, đúng là cậu ấy rồi!'],
  k04: ['doc', "I have no picture. I can't tell you what's out there.", 'Tôi không có hình. Tôi không thể nói cho anh biết thứ gì đang ở ngoài đó.'],
  k05: ['hale', "Good. Then you can't tell me not to open it.", 'Tốt. Vậy thì anh cũng hết đường cấm tôi mở.'],
  k06: ['hale', "Hey. Hey, I've got you. Don't look back. Come on. Up.", 'Này. Này, tôi giữ được cậu rồi. Đừng nhìn lại. Nào, đứng dậy.'],
  k07: ['hale', "She'd be so mad at you. Come on, kid. Let's get you home.", 'Em cậu mà biết thì nó giận cậu lắm đấy. Đi nào. Tôi đưa cậu về.'],
  h01: ['child', 'Help me. Please.', 'Cứu em với. Làm ơn.'],
  h02: ['doc', "It isn't looking at the subject.", 'Nó không nhìn đối tượng.'],
  h03: ['doc', 'Who else is watching this?', 'Còn ai khác đang xem đoạn phim này?'],
  h04: ['child', 'Down here.', 'Dưới này nè.'],
};

export const SPEAKERS = {
  doc: { en: 'Dr. ██████', vi: 'TS. ██████' },
  fake: { en: 'Dr. ██████', vi: 'TS. ██████' }, // on purpose: the player is never told
  hale: { en: 'Agent Hale', vi: 'Đặc vụ Hale' },
  tech: { en: 'Technician', vi: 'Kỹ thuật viên' },
  d9884: { en: 'June', vi: 'June' },
  child: { en: '[from below]', vi: '[từ bên dưới]' },
  you: { en: 'You', vi: 'Bạn' },
};
