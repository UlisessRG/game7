*** Settings ***
Library           resources/socket_library.py
Suite Teardown    Disconnect All Players

*** Test Cases ***

Enviar una letra genera gameUpdate
    [Documentation]    Al enviar una letra el jugador debe recibir gameUpdate
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Send Letter    jugador1    A
    Wait For Event    jugador1    gameUpdate
    Event Should Exist    jugador1    gameUpdate
    [Teardown]    Disconnect All Players

Letra incorrecta suma un intento fallido
    [Documentation]    Una letra que no está en la palabra suma 1 intento
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Send Letter    jugador1    X
    Wait For Event    jugador1    gameUpdate
    Game State Should Have Attempts    jugador1    1
    [Teardown]    Disconnect All Players

No se puede repetir una letra
    [Documentation]    Enviar la misma letra dos veces no cambia el estado
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Send Letter    jugador1    A
    Wait For Event    jugador1    gameUpdate
    Clear Event    jugador1    gameUpdate
    Send Letter    jugador1    A
    Sleep    1s
    Event Should Not Exist    jugador1    gameUpdate
    [Teardown]    Disconnect All Players

Rival también recibe gameUpdate cuando el jugador envía letra
    [Documentation]    El oponente debe ver el progreso del otro jugador
    Connect Player    jugador1
    Connect Player    jugador2
    Wait For Event    jugador1    gameStart
    Wait For Event    jugador2    gameStart
    Send Letter    jugador1    A
    Wait For Event    jugador2    gameUpdate
    Event Should Exist    jugador2    gameUpdate
    [Teardown]    Disconnect All Players