extends Control

@onready var title_label: Label = $MarginContainer/VBoxContainer/TitleLabel
@onready var question_label: RichTextLabel = $MarginContainer/VBoxContainer/QuestionLabel
@onready var answer_input: LineEdit = $MarginContainer/VBoxContainer/AnswerInput
@onready var next_button: Button = $MarginContainer/VBoxContainer/NextButton
@onready var http_request: HTTPRequest = $HTTPRequest

var current_question_index := 0
var answers := {}

var questions = [
	{
		"id": "name",
		"title": "Первый ключ",
		"text": "Как мне называть тебя?",
		"placeholder": "Например: Анна"
	},
	{
		"id": "birth_date",
		"title": "Второй ключ",
		"text": "Когда ты родилась?",
		"placeholder": "ДД.ММ.ГГГГ, например: 12.05.1990"
	},
	{
		"id": "main_request",
		"title": "Третий ключ",
		"text": "Что сейчас больше всего откликается внутри?",
		"placeholder": "Например: отношения, тревога, усталость, поиск себя..."
	},
	{
		"id": "emotional_state",
		"title": "Четвёртый ключ",
		"text": "Какое чувство чаще всего возвращается к тебе в последнее время?",
		"placeholder": "Например: пустота, злость, страх, надежда..."
	},
	{
		"id": "desired_change",
		"title": "Пятый ключ",
		"text": "Что бы ты хотела изменить в своём внутреннем состоянии?",
		"placeholder": "Например: стать спокойнее, вернуть уверенность..."
	}
]

func _ready() -> void:
	next_button.pressed.connect(_on_next_pressed)
	answer_input.text_submitted.connect(_on_text_submitted)
	http_request.request_completed.connect(_on_profile_saved)

	_show_question()


func _show_question() -> void:
	var question = questions[current_question_index]

	title_label.text = question["title"]
	question_label.text = question["text"]
	answer_input.placeholder_text = question["placeholder"]
	answer_input.text = ""
	answer_input.grab_focus()


func _on_next_pressed() -> void:
	_save_current_answer()


func _on_text_submitted(_text: String) -> void:
	_save_current_answer()


func _save_current_answer() -> void:
	var question = questions[current_question_index]
	var answer = answer_input.text.strip_edges()

	if answer == "":
		return

	answers[question["id"]] = answer

	current_question_index += 1

	if current_question_index >= questions.size():
		_send_profile_to_backend()
		return

	_show_question()


func _send_profile_to_backend() -> void:
	next_button.disabled = true
	question_label.text = "Айлория сохраняет твои ключи..."

	var url = "http://127.0.0.1:3000/profile/save"
	var headers = ["Content-Type: application/json"]

	var body = JSON.stringify({
		"user_id": "player_1",
		"answers": answers
	})

	var error = http_request.request(url, headers, HTTPClient.METHOD_POST, body)

	if error != OK:
		question_label.text = "Не удалось сохранить ответы."
		next_button.disabled = false


func _on_profile_saved(result, response_code, headers, body) -> void:
	if response_code != 200:
		question_label.text = "Backend не сохранил ответы."
		next_button.disabled = false
		return

	get_tree().change_scene_to_file("res://scenes/SparkRevealScene.tscn")
