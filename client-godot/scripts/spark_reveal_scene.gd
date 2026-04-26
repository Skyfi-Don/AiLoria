extends Control

@onready var result_text: RichTextLabel = $MarginContainer/VBoxContainer/ScrollContainer/ResultText
@onready var continue_button: Button = $MarginContainer/VBoxContainer/ContinueButton
@onready var http_request: HTTPRequest = $HTTPRequest

func _ready() -> void:
	continue_button.pressed.connect(_on_continue_pressed)
	http_request.request_completed.connect(_on_request_completed)

	result_text.text = "Айлория вслушивается в твои ответы..."
	continue_button.disabled = true

	_request_profile_result()


func _request_profile_result() -> void:
	var url = "http://127.0.0.1:3000/profile/reveal"
	var headers = ["Content-Type: application/json"]

	var body = JSON.stringify({
		"user_id": "player_1"
	})

	var error = http_request.request(url, headers, HTTPClient.METHOD_POST, body)

	if error != OK:
		result_text.text = "Не удалось обратиться к Айлории."
		continue_button.disabled = false


func _on_request_completed(result, response_code, headers, body) -> void:
	if response_code != 200:
		result_text.text = "Айлория пока не смогла прочитать твои ответы."
		continue_button.disabled = false
		return

	var text = body.get_string_from_utf8()
	var json = JSON.parse_string(text)

	if json == null:
		result_text.text = "Ответ Айлории был неясен."
		continue_button.disabled = false
		return

	result_text.text = json["data"]["text"]
	continue_button.disabled = false


func _on_continue_pressed() -> void:
	get_tree().change_scene_to_file("res://scenes/SparkRevealScene.tscn")
