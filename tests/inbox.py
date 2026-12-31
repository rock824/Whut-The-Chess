"""Disposable STARTTLS inbox. Only synthetic local messages are accepted."""
import email.policy
import signal
import ssl
import sys
from email.parser import BytesParser

from aiosmtpd.controller import Controller


class Inbox:
    async def handle_DATA(self, server, session, envelope):
        if envelope.rcpt_tos != ["player@example.invalid"]:
            return "550 Unexpected recipient"
        msg = BytesParser(policy=email.policy.default).parsebytes(envelope.content)
        body = msg.get_body(preferencelist=("plain",)).get_content()
        html = msg.get_body(preferencelist=("html",)).get_content()
        links = [line for line in body.splitlines() if line.startswith(sys.argv[3] + "/#")]
        if len(links) != 1 or links[0] not in html:
            return "550 Incorrect recovery origin or message"
        # Private pipe consumed by the test, never CI stdout.
        print(links[0], flush=True)
        return "250 Accepted"


tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
tls.load_cert_chain(sys.argv[1], sys.argv[2])
controller = Controller(
    Inbox(), hostname="127.0.0.1", port=18025, tls_context=tls,
    require_starttls=True, auth_required=True,
    auth_callback=lambda mechanism, user, password: (user, password) == (b"qa", b"fixture"),
)
controller.start()
signal.pause()
