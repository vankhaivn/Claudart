# Hướng dẫn quy trình CLAUDART

[English](WORKFLOW.md) · [README](../README_VI.md)

Hướng dẫn này giải thích cách làm việc với CLAUDART sau khi cài: một phiên trông như thế nào, việc nên lớn cỡ nào, bạn sẽ được nhờ review những gì và thông tin được lưu ở đâu.

Tài liệu mô tả cách hoạt động, không liệt kê mọi rule. Contract chính xác mà agent tuân theo nằm trong `.claude/rules/` và `.claude/skills/` (Claude Code) hoặc `.codex/guidelines/` và `.agents/skills/` (Codex).

## 1. Một phiên bình thường

```text
/cda-start  →  làm việc  →  /cda-checkpoint
```

**Bắt đầu.** `/cda-start` (hoặc `$cda-start`) cho biết việc nào đang làm, việc nào đang chờ bạn, việc nào lâu chưa cập nhật và mục hẹn nào đã tới ngày. Lệnh này cố ý nhẹ. Nếu tin nhắn của bạn đã nêu việc cần làm, agent làm tiếp luôn.

**Làm việc.** Cứ nhờ việc bạn cần. Agent tự chọn quy mô phù hợp (xem bên dưới).

**Checkpoint.** Chạy `/cda-checkpoint` ở điểm dừng tự nhiên, trước khi nghỉ lâu, hoặc giữa một cuộc điều tra khó khi context sắp đầy. Lệnh này:

- so việc đang mở với những gì thật sự có trong code và Git;
- tự ghi bài học và sự thật của phiên vào đúng chỗ, không hỏi trước, rồi báo cho bạn để bạn bỏ mục nào không đồng ý;
- viết lại `CONTEXT.md`, trong đó mục đầu tiên nói rõ phiên sau bắt đầu từ đâu, gồm cả giả thuyết đang theo và những hướng đã loại;
- đọc lại chính lời bạn từ transcript nếu phiên đã bị compact, để điều bạn chỉ nói một lần không bị mất;
- commit, rồi báo việc nào đang chờ bạn.

Claude Code và Codex đọc ghi cùng thư mục `.claudart/`, nên bạn có thể đổi công cụ giữa các phiên. Dùng lần lượt, đừng cho hai bên cùng sửa một file một lúc.

## 2. Chọn quy mô công việc

| Chế độ             | Dùng khi                                                   | Lưu lại gì                           |
| ------------------ | ---------------------------------------------------------- | ------------------------------------ |
| Nhờ thẳng          | Thay đổi nhỏ và rõ ràng                                    | Không có gì thêm, chỉ lịch sử Git    |
| Task (`/cda-task`) | Việc cần kế hoạch giữ được qua gián đoạn, hoặc bạn yêu cầu | Một file `TASK.md`                   |
| Spec (`/cda-spec`) | Cả một nhiệm vụ nhiều giai đoạn mà bạn duyệt một lần       | Một thư mục trong `.claudart/specs/` |

Sửa nhiều file không có nghĩa là phải lập kế hoạch. Một spec đang chạy thay cho task trong phạm vi của nó.

## 3. Task

`/cda-task <task>` tạo `.claudart/tasks/YYYY-MM-DD-NNN-<slug>/TASK.md`. File này là nơi duy nhất giữ trạng thái của việc đó: bước kế tiếp, mục tiêu, các bước kèm cách kiểm tra, tiêu chí nghiệm thu, các quyết định và kết quả. Một phiên khác, hoặc một model rẻ hơn, có thể làm tiếp từ đó. File phụ chỉ đặt vào `artifacts/` khi thật sự cần.

### Bạn sẽ thấy gì

Bạn không bao giờ phải đọc `TASK.md`. Khi kế hoạch xong, agent nói với bạn trong khoảng một màn hình: hiện đang vướng gì, sau khi xong sẽ ra sao, các bước bằng lời thường, và bạn sẽ phải kiểm tra hay quyết định điều gì. Nếu bạn chỉ nhờ lập kế hoạch, agent chờ bạn nói "làm đi". Nếu bạn đã nhờ làm, agent bắt đầu ngay.

### Ai duyệt cuối

- **Agent** tự đóng task khi mọi tiêu chí đều kiểm tra khách quan được, ví dụ "request lỗi thì nút submit bấm lại được", hoặc khi chỉ agent dùng kết quả đó.
- **Bạn** duyệt khi kết quả cần bạn đánh giá, cần thiết bị hay tài khoản agent không truy cập được, hoặc khi bạn yêu cầu được duyệt.

Khi bạn là người review, agent làm xong mọi thứ nó tự kiểm được, cho bạn xem kết quả thật và chỉ hỏi phần đánh giá còn lại. Nói "ổn rồi" hoặc "đóng đi" để kết thúc, hoặc mô tả lỗi để mở lại task. Chỉ bạn mới được hoãn hay hủy việc thuộc task.

Khi đóng task, agent xét từng điều đã tìm ra xem phiên sau có cần không, lưu điều đủ điều kiện thành knowledge và báo cho bạn. Sau đó thư mục được chuyển vào `tasks/done/`. Việc phát sinh sau khi nghiệm thu là task mới.

```text
planning ──làm đi──▶ in-progress ──agent chứng minh đủ──▶ done
                         │
                         └──agent làm xong phần mình──▶ awaiting-review ──bạn xác nhận──▶ done
                                                              └──bạn báo lỗi──▶ in-progress
```

Task cũng có thể ở trạng thái `blocked` hoặc `cancelled`. Muốn làm tiếp sau này, chỉ cần nêu tên task.

## 4. Spec cho việc lớn

`/cda-spec <mission>` phỏng vấn bạn, có thể dựng một proof of concept nhỏ, rồi viết kế hoạch đủ chi tiết để chạy mà không cần cuộc trò chuyện ban đầu. Lệnh này không viết code sản phẩm.

| File         | Chứa                                                     |
| ------------ | -------------------------------------------------------- |
| `SPEC.md`    | Mục tiêu đã duyệt, kịch bản nghiệm thu, giới hạn phạm vi |
| `ROADMAP.md` | Các giai đoạn và hạng mục, mỗi hạng mục có cách kiểm tra |
| `NOTES.md`   | Suy luận còn mở và các bẫy cần tránh                     |
| `LEDGER.md`  | Nhật ký bằng chứng, chỉ ghi thêm                         |
| `artifacts/` | File proof of concept đã duyệt                           |

Bạn duyệt `SPEC.md` và `ROADMAP.md` một lần. Lần duyệt đó áp dụng cho mọi việc trong phạm vi; thay đổi đáng kể về phạm vi thì phải duyệt lại.

Sau đó `/cda-spec-run <slug>` đi lần lượt theo roadmap: làm, kiểm tra, ghi bằng chứng, sang việc tiếp. Bước kiểm tra thất bại chỉ được thử lại với một hướng khác, và khi cùng một lỗi quay lại sau hai lần sửa thì agent dừng hạng mục đó và nói cần gì để gỡ.

Khi mọi thứ đạt, agent dừng ở `awaiting-final-review`. Chỉ bạn mới đánh dấu spec là xong.

## 5. Thông tin nào để ở đâu

| Nơi lưu                     | Chứa                                       | Không chứa                                        |
| --------------------------- | ------------------------------------------ | ------------------------------------------------- |
| `CONTEXT.md`                | Điều đang đúng lúc này, để làm tiếp        | Lịch sử, tài liệu tham khảo                       |
| `LATER.md`                  | Việc hẹn làm vào một ngày sau              | Việc đang làm                                     |
| `OWNER.md`                  | Cách bạn muốn làm việc với agent           | Quy ước code, secret                              |
| `JOURNAL.md`                | Quyết định ngoài task, việc tốn công       | Chỉ dẫn, nhật ký từng bước                        |
| `rules/` hoặc `guidelines/` | Agent nên hành xử thế nào                  | Sự thật về dự án                                  |
| `knowledge/`                | Điều agent tìm ra về dự án                 | Kế hoạch, phỏng đoán, việc đang làm               |
| `tasks/`, `specs/`          | Công việc, bằng chứng và lịch sử của nó    | Tài liệu dự án chung                              |
| `docs/`                     | Dự án là gì, đi hướng nào, vận hành ra sao | Ghi chú cập nhật theo ngày, kết quả test, mã task |

Danh sách task và spec (`tasks/index.md`, `specs/INDEX.md`) do script sinh ra từ chính các file công việc. Không ai sửa tay.

**Hồ sơ owner.** Khi bạn sửa agent hoặc nêu một ưu tiên lâu dài, agent thêm một dòng có ngày vào `OWNER.md` và báo cho bạn. File này chỉ giữ điều đúng với mọi việc. Điều thuộc riêng một mảng thì vào rule của mảng đó, sự thật thì vào knowledge, còn mô tả sản phẩm thì vào tài liệu của nó. Một lần cho phép duy nhất không bao giờ bị ghi thành cho phép thường trực. Khi một dòng trong hồ sơ khiến agent dừng lại hay chọn cách khác, agent nêu tên dòng đó để bạn sửa nếu nó không còn đúng. Chỉ dẫn hiện tại của bạn luôn thắng file này.

**Knowledge.** Một sự thật thuộc về đây khi nó vẫn đúng và hữu ích dù ngày mai task hiện tại bị hủy, và chưa có code, schema hay tài liệu nào nói. Lỗi đã giải quyết mà có thể gặp lại thì ghi theo triệu chứng, kèm nguyên nhân và môi trường đã được sửa hay chưa. Agent tra ở đây trước khi điều tra bất cứ điều gì.

**Tài liệu dự án.** Dự án mới bắt đầu bằng một trang, `docs/product.md`: mục tiêu, dành cho ai, hướng đi, điều sẽ không làm và cột mốc lớn kế tiếp. Trang về kiến trúc, phát triển hay vận hành chỉ thêm khi có điều cần nói mà code không cho thấy. Bạn quyết định nội dung các trang này; điều agent tìm ra thì vào knowledge. Cột mốc xong thì rời khỏi trang, lịch sử do Git giữ. Dự án đã có tài liệu đang được duy trì thì giữ nguyên bố cục của nó.

**Dọn dẹp.** `/cda-tidy` dọn tài liệu, knowledge và trạng thái hiện tại khi chúng đã cũ hoặc nhiễu. Lệnh này cũng chuyển các dòng trong `OWNER.md` thuộc riêng một mảng về đúng chỗ. Mỗi lần chỉ xem phần đã đổi kể từ lần trước, và checkpoint sẽ gợi ý chạy khi trang sản phẩm quá dài.

**Kiểm tra.** Một script chỉ đọc tìm cấu trúc, metadata và liên kết hỏng. Nó không biết một phát biểu có đúng hay không. Chạy dòng ứng với từng lớp bạn đã cài:

```bash
bash .claude/scripts/doctor-check.sh --layer claude
bash .codex/scripts/doctor-check.sh --layer codex
```

## 6. Git

- Agent tạo **commit local** cho việc đã kiểm tra xong, trừ khi cấu hình global, repository hoặc bạn nói khác.
- Agent chỉ stage phần việc của nó đã sửa, không bao giờ thêm dòng ghi công AI hay đặt tên branch theo agent.
- Thay đổi state trong một task đang mở được commit cùng nhau ở mốc kế tiếp, như xong một phase, đóng task hoặc checkpoint.
- Agent không bao giờ push, merge, rebase, tag hay đổi cấu hình Git khi chưa được bạn cho phép rõ ràng.
- Một spec có thể đặt `commits: per-task` (mặc định), `per-phase` hoặc `user` (không tự commit).

## 7. Agent phụ

Agent có thể giao một phần việc có giới hạn cho agent phụ khi nhờ vậy việc chạy song song được, một cuộc tìm kiếm lớn không làm đầy cuộc trò chuyện, hoặc có thêm một góc nhìn độc lập. Nó chọn model rẻ nhất làm được phần đó, không bao giờ cao hơn model của phiên trừ khi bạn yêu cầu, và tự kiểm tra rồi ghép kết quả.

## 8. Lệnh

| Claude Code            | Codex                  | Mục đích                                    |
| ---------------------- | ---------------------- | ------------------------------------------- |
| `/cda-start`           | `$cda-start`           | Định hướng phiên                            |
| `/cda-checkpoint`      | `$cda-checkpoint`      | Lưu trạng thái, bài học và sự thật          |
| `/cda-task <task>`     | `$cda-task <task>`     | Tạo hoặc tiếp tục một task                  |
| `/cda-spec <mission>`  | `$cda-spec <mission>`  | Tạo và duyệt spec                           |
| `/cda-spec-run <slug>` | `$cda-spec-run <slug>` | Chạy spec đã duyệt tới bước review cuối     |
| `/cda-whiteboard`      | `$cda-whiteboard`      | Giải thích một vấn đề bằng hình kèm ghi chú |
| `/cda-tidy`            | `$cda-tidy`            | Dọn tài liệu, knowledge và trạng thái       |
| `/cda-upgrade`         | `$cda-upgrade`         | Cập nhật CLAUDART từ upstream               |

Workflow chỉ chạy khi bạn yêu cầu, bằng lệnh hoặc bằng lời.

## 9. Cấu trúc sau khi cài

```text
CLAUDE.md          # loader của Claude Code
AGENTS.md          # loader của Codex
.claudart/         # trạng thái chung: CONTEXT, OWNER, JOURNAL, knowledge/, tasks/, specs/
.claude/           # Claude Code: skills/, rules/, references/, scripts/
.codex/            # Codex: guidelines/, references/, scripts/, config.toml
.agents/skills/    # skill của Codex
```

Bạn chỉ có những lớp đã cài. Task, spec và topic knowledge xuất hiện dần khi dự án phát triển.

Nâng cấp bản cài sẵn có thì chạy `/cda-upgrade` (hoặc `$cda-upgrade`); lệnh này làm theo [INTEGRATE.md](../INTEGRATE.md). Muốn đóng góp cho CLAUDART, xem [CONTRIBUTING.md](../CONTRIBUTING.md).
